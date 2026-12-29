const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

export const getClientInactivityDaysLeft = (customer, now = Date.now()) => {
  if (!["active", "reminder_sent"].includes(customer?.broker_client_inactivity_status)) {
    return null;
  }

  const deadline = customer?.broker_client_detachment_due_at;
  if (!deadline) return null;

  const deadlineTime = new Date(deadline).getTime();
  if (!Number.isFinite(deadlineTime)) return null;

  return Math.max(0, Math.ceil((deadlineTime - now) / DAY_IN_MILLISECONDS));
};
