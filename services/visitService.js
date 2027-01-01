import api from './projectApi';

export const visitService = {
  // Get the authenticated broker's visits for one of their customer requirements.
  listCustomerVisits: async (requirementId, { signal } = {}) => {
    try {
      const response = await api.get(`/api/v1/broker/customer/${requirementId}/site-visits`, { signal });
      return response.data;
    } catch (error) {
      throw {
        message: error.response?.data?.message || error.message || 'Failed to fetch customer site visits',
        status: error.response?.status,
        details: error.response?.data,
      };
    }
  },

  // Get visit statistics for a project
  getVisitStats: async (projectId) => {
    try {

      const response = await api.get(`/api/v1/projects/${projectId}/visits/stats`);

      return response.data;
    } catch (error) {

      throw {
        message: error.response?.data?.message || error.message || 'Failed to fetch visit stats',
        status: error.response?.status,
        details: error.response?.data,
      };
    }
  },

  // Get upcoming visits for a project
  getUpcomingVisits: async (projectId, limit = 10) => {
    try {

      const response = await api.get(`/api/v1/projects/${projectId}/visits/upcoming`, {
        params: { limit }
      });

      return response.data;
    } catch (error) {

      throw {
        message: error.response?.data?.message || error.message || 'Failed to fetch upcoming visits',
        status: error.response?.status,
        details: error.response?.data,
      };
    }
  },

  // List all visits for a project with pagination and filtering
  listVisits: async (projectId, options = {}) => {
    try {
      const { status = 'all', page = 1, limit = 10 } = options;


      const response = await api.get(`/api/v1/projects/${projectId}/visits`, {
        params: { status, page, limit }
      });


      return response.data;
    } catch (error) {

      throw {
        message: error.response?.data?.message || error.message || 'Failed to fetch visits',
        status: error.response?.status,
        details: error.response?.data,
      };
    }
  },
};
