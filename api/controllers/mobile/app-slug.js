/**
 * mobile/app-slug.js
 * @apiDescription Respond with the index.html of the Mobile PWA for an App
 * found by its URL slug. Pretty URL:
 *    /{tenant}/mobile/{appSlug}   ex: /admin/mobile/kitchen-sink-pwa
 *
 * @api {get} /:tenant/mobile/:appSlug
 * @apiParam {string} tenant
 * @apiParam {string} appSlug  slug of the App label
 * @apiGroup Mobile
 * @apiPermission None
 * @apiSuccess (200) {HTML} html
 * @apiError (404) App not found (or the slug matches more than one App)
 */

module.exports = function (req, res) {
   req.ab.log("mobile/app-slug():");

   const appSlug = req.param("appSlug");
   const tenantID = req.ab.tenantID;

   // The tenant in the path must be the tenant this request resolved to
   // (see policies/authTenant.js). Otherwise /anything/mobile/{slug} would
   // load the same App as /{tenant}/mobile/{slug}.
   if (req.param("tenant") !== tenantID) {
      res.status(404).send("Not found");
      return;
   }

   req.ab.serviceRequest(
      "definition_manager.app-id-by-slug",
      { slug: appSlug },
      (err, result) => {
         if (err) {
            req.ab.log("Error finding App for slug:", err);
            return res.ab.error(err);
         }

         if (!result?.ID) {
            // NOTE: don't echo the slug back, it comes from the URL (XSS).
            res.status(404).send(
               result?.matches > 1
                  ? "More than one App matches this URL"
                  : "No App found for this URL",
            );
            return;
         }

         res.view("mobile_pwa.ejs", {
            layout: false,
            appID: result.ID,
            tenantID,
         });
      },
   );
};
