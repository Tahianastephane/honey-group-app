import api from './api';

export const getPromotions = (hotelId = '') => {
  const url = hotelId ? `/promotions?hotel_id=${hotelId}` : '/promotions';
  return api.get(url);
};

export const getActivePromotionsByHotel = (hotelId) => {
  return api.get(`/promotions/hotel/${hotelId}/active`);
};

export const createPromotion = (data) => {
  return api.post('/promotions', data);
};

export const togglePromotionActive = (id) => {
  return api.patch(`/promotions/${id}/toggle`);
};

export const deletePromotion = (id) => {
  return api.delete(`/promotions/${id}`);
};
