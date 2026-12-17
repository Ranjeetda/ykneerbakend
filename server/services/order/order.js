const OrderModel = require("../../models/order");

exports.completedOrders = async(userId) => {
    
    const orders = await OrderModel.count({
        userId: userId,
        status:"DELIVERED"
    })

    return orders;
}

