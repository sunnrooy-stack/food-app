const CartModel = require('../models/cartModel');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

exports.getCart = asyncHandler(async (req, res) => {
  const cart = await CartModel.getCart(req.user.id);
  res.json({ success: true, cart });
});

exports.addToCart = asyncHandler(async (req, res) => {
  const { menu_item_id, food_item_id, quantity, customizations, replaceCart } = req.body;
  const targetId = Number(food_item_id || menu_item_id);
  if (!targetId) {
    throw new AppError('food_item_id or menu_item_id is required.', 400);
  }

  const result = await CartModel.addItem(req.user.id, {
    menu_item_id: targetId,
    quantity: Number(quantity) || 1,
    customizations: Array.isArray(customizations) ? customizations : [],
    replaceCart: Boolean(replaceCart),
  });

  if (result.conflict) {
    return res.status(409).json({
      success: false,
      code: 'RESTAURANT_CONFLICT',
      message: `Your cart has items from ${result.currentRestaurantName}. Replace with ${result.newRestaurantName}?`,
      currentRestaurantName: result.currentRestaurantName,
    });
  }
  if (result.error) {
    throw new AppError(result.error, 400);
  }

  res.status(201).json({
    success: true,
    message: 'Added to cart',
    cart: result.cart,
  });
});

exports.updateCartItem = asyncHandler(async (req, res) => {
  const cartItemId = Number(req.params.id);
  const { quantity } = req.body;
  if (quantity === undefined) {
    throw new AppError('quantity is required.', 400);
  }

  const cart = await CartModel.updateQuantity(req.user.id, cartItemId, Number(quantity));
  res.json({ success: true, cart });
});

exports.removeCartItem = asyncHandler(async (req, res) => {
  const cart = await CartModel.removeItem(req.user.id, Number(req.params.id));
  res.json({ success: true, cart });
});

exports.clearCart = asyncHandler(async (req, res) => {
  const cart = await CartModel.clear(req.user.id);
  res.json({ success: true, cart });
});
