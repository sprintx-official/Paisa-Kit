import { Money } from "@paisakit/core";

const price = Money.fromMajor("1234.50");
const fee = Money.fromMinor(5000);
const total = price.add(fee);

process.stdout.write(`${total.toString()}\n`);
