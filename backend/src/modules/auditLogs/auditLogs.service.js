import { auditLogsRepository } from './auditLogs.repository.js';

export const auditLogsService = {
  async log(entry, client = null) {
    return auditLogsRepository.create(entry, client);
  },

  async listLogs(filters) {
    return auditLogsRepository.findAll(filters);
  },
};
