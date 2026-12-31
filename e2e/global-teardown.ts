import { cleanUp } from "./helpers";

export default async function globalTeardown() {
  await cleanUp();
}
