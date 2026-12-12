import { generateTestCases } from "./services/testGenerator";

const requirements = [
  "User can login with email and password. Wrong password shows an error.",
  "User can add a product to the cart and see the cart count increase.",
  "Search box returns products matching the keyword. Empty search shows a message.",
  "User can reset password via an email link that expires in 15 minutes.",
];

async function main() {
  for (const r of requirements) {
    const suite = await generateTestCases(r);
    console.log("\n===", r);
    console.log(JSON.stringify(suite, null, 2));
  }
}
main();