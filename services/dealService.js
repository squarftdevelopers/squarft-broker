import api from './projectApi';

const normalizeServiceError = (error, fallbackMessage) => ({
  message: error.response?.data?.message || error.message || fallbackMessage,
  status: error.response?.status,
  details: error.response?.data,
});

export const dealService = {
  // Get all deals for a project
  getDealsByProjectId: async (projectId) => {
    try {

      const response = await api.get(`/api/project-developer/projects/${projectId}/deals`);

      return response.data;
    } catch (error) {

      throw normalizeServiceError(error, 'Failed to fetch deals');
    }
  },

  // Get deal by ID
  getDealById: async (dealId) => {
    try {

      const response = await api.get(`/api/project-panel/deals/${dealId}`);

      return response.data;
    } catch (error) {

      throw normalizeServiceError(error, 'Failed to fetch deal');
    }
  },

  // Get payment schedule for a deal
  getPaymentSchedule: async (dealId) => {
    try {

      const response = await api.get(`/api/project-developer/inventory-deals/${dealId}/payment-schedule`);

      return response.data;
    } catch (error) {

      throw normalizeServiceError(error, 'Failed to fetch payment schedule');
    }
  },

  // Get payment transactions for a deal
  getPaymentTransactions: async (dealId) => {
    try {

      const response = await api.get(`/api/project-panel/deals/${dealId}/payment-transactions`);

      return response.data;
    } catch (error) {

      throw normalizeServiceError(error, 'Failed to fetch payment transactions');
    }
  },

  // Collect payment for a milestone
  collectPayment: async (milestoneId, paymentData) => {
    try {

      const response = await api.post(
        `/api/project-developer/inventory-deal-milestones/${milestoneId}/collect`,
        paymentData
      );

      return response.data;
    } catch (error) {

      throw normalizeServiceError(error, 'Failed to collect payment');
    }
  },

  // Get clicked inventory unit details for the deal/property modal
  getInventoryUnitDetails: async (unitId) => {
    try {

      const response = await api.get(`/api/project-developer/inventory-units/${unitId}/details`);

      return response.data;
    } catch (error) {

      throw normalizeServiceError(error, 'Failed to fetch inventory unit details');
    }
  },
};
