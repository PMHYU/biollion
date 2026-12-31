import { cleanUp } from "./helpers";

export default async function globalSetup() {
  await cleanUp();
}
