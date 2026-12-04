import { canTransition, type PublicUser, type TicketStatus } from '../../shared/rules.js'
import { HttpError } from '../../common/http-error.js'
import {
  findTicketById,
  insertTicket,
  insertTicketEvent,
  queryEvents,
  queryTickets,
  updateTicketStatus,
  withTransaction,
  type Ticket,
} from './ticket.repository.js'

function assertCanView(user: PublicUser, ticket: Ticket) {
  if (user.role === 'reporter' && ticket.creatorId !== user.id) {
    throw new HttpError(403, '无权查看这张工单')
  }
}

export async function listTickets(
  user: PublicUser,
  query: { status?: TicketStatus; q?: string; page: number; pageSize: number },
) {
  return queryTickets({
    creatorId: user.role === 'reporter' ? user.id : null,
    page: query.page,
    pageSize: query.pageSize,
    ...(query.status ? { status: query.status } : {}),
    ...(query.q ? { q: query.q } : {}),
  })
}

export async function createTicket(user: PublicUser, input: Parameters<typeof insertTicket>[1]) {
  const id = await insertTicket(user.id, input)
  const ticket = await findTicketById(id)
  if (!ticket) throw new HttpError(500, '工单创建后没有找到')
  return ticket
}

export async function getTicket(user: PublicUser, id: number) {
  const ticket = await findTicketById(id)
  if (!ticket) throw new HttpError(404, '工单不存在')
  assertCanView(user, ticket)
  return ticket
}

export async function transitionTicket(user: PublicUser, id: number, to: TicketStatus) {
  await withTransaction(async (conn) => {
    const current = await findTicketById(id, conn)
    if (!current) throw new HttpError(404, '工单不存在')
    assertCanView(user, current)
    if (!canTransition(user.role, current.status, to)) {
      throw new HttpError(409, '不能这样变更状态')
    }
    const affected = await updateTicketStatus(conn, id, current.status, to)
    if (affected !== 1) {
      throw new HttpError(409, '状态已经变过了')
    }
    await insertTicketEvent(conn, { ticketId: id, actorId: user.id, from: current.status, to })
  })
  return getTicket(user, id)
}

export async function listEvents(user: PublicUser, id: number) {
  await getTicket(user, id)
  return queryEvents(id)
}
