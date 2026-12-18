import { eventActions } from "../../shared/events/actions.js";
import { eventHandler } from "../../shared/events/index.js";
import { OrganizationRepository } from './organization.repository.js';

eventHandler.on(eventActions.ACTIVATE_ORGANIZATION, async (payload) => {
  const { organizationId, userId } = payload;
  await OrganizationRepository.activate(organizationId, userId);
});
