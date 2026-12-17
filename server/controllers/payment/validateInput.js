
exports.validateInput = (orderAmount, orderCurrency, customerId, customerPhone) => {
    if (orderAmount == null) {
        return { isValid: false, message: "Order amount is missing" }
    } else if (orderCurrency == null) {
        return { isValid: false, message: "Order currency is missing" }
    } else if (customerId == null) {
        return { isValid: false, message: "Customer id is missing" }
    } else if (customerPhone == null) {
        return { isValid: false, message: "Cutomer phone is missing" }
    } else {
        return { isValid: true}
    }
}