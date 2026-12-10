import { createVercelHandler } from "../server/vercel.mjs";
const serve = createVercelHandler();
export { serve as GET, serve as HEAD, serve as POST, serve as PATCH, serve as PUT, serve as DELETE, serve as OPTIONS };
