// =====================================================================
// TEMP-TEST-RULE  -  TEMPORARY, FOR CLIENT TESTING ONLY
//
// Client wants to see the win flow quickly, so for a test period every
// Nth round of a player's session is forced to be a win (N = 3).
// The real game algorithm in HomeController.playinsert (the 4320-turn
// cycle, GetNextGlobalTurnNumber, TurnPrizeTiers) is NOT changed: it still
// runs for every round and still advances the shared counter. This only
// upgrades a round that the real algorithm decided was a loss into a win.
//
// ON/OFF:   ON by default (every 3rd round) - the default lives in this file,
//           NOT in appsettings.json, because the deploy script
//           (.github/workflows/deploy.yml, robocopy /XF appsettings.json)
//           never copies appsettings.json to the server (it holds the real
//           DB password), so a setting added to the repo's copy never reaches
//           the live site. To switch it OFF without a code change, put
//             "TempTestRule": { "WinEveryNthRound": 0 }
//           in the SERVER's own appsettings.json (or set the environment
//           variable TempTestRule__WinEveryNthRound=0) and recycle the app pool.
// REMOVE:   delete this file, the block marked TEMP-TEST-RULE in
//           HomeController.playinsert, and e2e/tests/temp-test-rule.spec.js.
//           (grep -r TEMP-TEST-RULE finds every piece.)
// =====================================================================
using System.Collections.Generic;
using System.Linq;
using DRAGINWIN.ENTITIES;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace DRAGINWIN.WEB
{
    public static class TempTestRule
    {
        private const string RoundKey = "TempTestRuleRound";

        // Every Nth round is a win. Overridable by config (0 = off), see above.
        public const int DefaultInterval = 3;

        // Prize used for a forced win: the game's smallest real tier ($5), so
        // the awarded product is the pick whose price is closest to $5 - the
        // same "closest price" rule the real algorithm uses.
        public const decimal ForcedTierAmount = 5m;

        // Counts one round for this player's session and says whether it is a
        // forced-win round (every Nth). Rounds are counted per browser session,
        // for guests and logged-in players alike. Always counts when enabled,
        // even if the real algorithm already awarded this round.
        public static bool IsForcedWinRound(HttpContext http)
        {
            var interval = http.RequestServices.GetRequiredService<IConfiguration>()
                .GetValue<int?>("TempTestRule:WinEveryNthRound") ?? DefaultInterval;
            if (interval <= 0) return false;

            var round = (http.Session.GetInt32(RoundKey) ?? 0) + 1;
            http.Session.SetInt32(RoundKey, round);
            return round % interval == 0;
        }

        // The pick to award for a forced win: closest price to the $5 tier,
        // same ordering as the real algorithm.
        public static Advertisement PickPrize(IEnumerable<Advertisement> all, IList<int> pickedIds)
        {
            return all
                .Where(a => pickedIds.Contains(a.Id))
                .OrderBy(a => System.Math.Abs(a.Price - ForcedTierAmount))
                .FirstOrDefault();
        }

        // Same JSON shape as the real algorithm's "awarded" object.
        public static object AwardedShape(Advertisement ad) => new
        {
            id = ad.Id,
            title = ad.Title,
            price = ad.Price,
            imageUrl = string.IsNullOrEmpty(ad.ImageFile) ? "/img/images/featured_game_thumb01.jpg" : DRAGINWIN.WEB.Extensions.AdImage.Url(ad.ImageFile),
        };
    }
}
