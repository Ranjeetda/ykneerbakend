function formatDeliveryTime(deliveryTime) {
    if (deliveryTime === null || deliveryTime === undefined || deliveryTime === "") {
        return "";
    }
    var date = new Date(deliveryTime); var monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var day = date.getDate().toString().padStart(2, '0');
    var month = monthNames[date.getMonth()];
    var year = date.getFullYear(); var hours = date.getHours().toString().padStart(2, '0');
    var minutes = date.getMinutes().toString().padStart(2, '0');
    var seconds = date.getSeconds().toString().padStart(2, '0');
    var formattedTime = day + ' ' + month + ' ' + year + ':: ' + hours + ':' + minutes + ':' + seconds; return formattedTime;
}