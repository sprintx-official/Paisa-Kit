const { createUblProvider } = require("@paisakit/ubl");

const ubl = createUblProvider({
  customer: process.env.UBL_CUSTOMER ?? "",
  userName: process.env.UBL_USERNAME ?? "",
  password: process.env.UBL_PASSWORD ?? "",
});

function saveOrder(payment) {
  process.stdout.write(
    `${payment.orderId}: ${payment.status}\n`,
  );
}

module.exports = { ubl, saveOrder };
