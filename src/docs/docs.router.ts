import { Router } from "express";
import swaggerUi from "swagger-ui-express";

const DOCS_DIR = `${import.meta.dirname}/../../docs`;

export const docsRouter = Router();

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.sendFile("openapi.yaml", { root: DOCS_DIR });
});

// swaggerUi.serve exposes all of swagger-ui-dist, including its demo page, which
// loads the Petstore API from an external server.
docsRouter.use("/index.html", (_req, res) => {
  res.redirect("/docs/");
});
docsRouter.use("/swagger-initializer.js", (_req, _res, next) => {
  next("router");
});

docsRouter.use(swaggerUi.serve);
docsRouter.get(
  "/",
  swaggerUi.setup(null, {
    swaggerOptions: {
      url: "/docs/openapi.yaml",
      // By default the page sends the description's address to
      // validator.swagger.io.
      validatorUrl: null,
    },
  }),
);
