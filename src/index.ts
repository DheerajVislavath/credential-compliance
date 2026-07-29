/**
 * index.ts — run your implementation and print a report.
 * `npm start` (with the server running in another terminal).
 *
 * You can change this file freely; it is not graded directly, but a working
 * end-to-end run is expected.
 */
import { getExpiringCredentials, getStateCompliance, fetchAllClinicians } from "./compliance.js";

const REFERENCE_DATE = process.env.REFERENCE_DATE ?? "2026-08-01";

async function main(): Promise<void> {


  const clinicians = await fetchAllClinicians();
  console.log("\nClinicians:");
  console.table(JSON.stringify(clinicians));
  console.log(`Reference date: ${REFERENCE_DATE}\n`);

  const expiring = await getExpiringCredentials(REFERENCE_DATE, 30);
  console.log(`Credentials expiring within 30 days: ${expiring.length}`);
  console.table(expiring.slice(0, 10));

  const compliance = await getStateCompliance(REFERENCE_DATE);
  console.log("\nPer-state compliance:");
  console.table(compliance);

}

main().catch((error: unknown) => {
  console.error(`\nError: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
