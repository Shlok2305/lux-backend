
const OrderStatusMapping = {
  "created": "Created",
  "attempted": "Attempted",
  "paid": "Paid", 
}
const OrderStatusReverseMapping = {
  "Created": "created",
  "Attempted": "attempted",
  "Paid": "paid"
}

const RazoprayWerbookStatusMapping = {
  "authorized": "Authorized",
  "captured": "Captured",
  "failed": "Failed",
  "refunded": "Refunded",
  "paid": "Paid"
}

const RazorpayEventMapping = {
  Authorized:"Authorized",
  Captured:"Captured",
  Failed:"Failed",
  Refunded: "Refunded",
  Paid: "Paid"
}

const RazorpayEventReverseMapping = {
  "payment.authorized": "Authorized",
  "payment.captured": "Captured",
  "payment.failed": "Failed",
  "payment.refunded": "Refunded",
  "order.paid": "Paid"
}


const RazorpayEventsOrder = [
  OrderStatusMapping.created,
  RazoprayWerbookStatusMapping.authorized,
  RazoprayWerbookStatusMapping.captured,
  RazoprayWerbookStatusMapping.paid,
  RazoprayWerbookStatusMapping.refunded,
  RazoprayWerbookStatusMapping.failed
]

export {
  OrderStatusMapping,
  RazorpayEventMapping,
  RazorpayEventsOrder,
  RazorpayEventReverseMapping,
  RazoprayWerbookStatusMapping
}