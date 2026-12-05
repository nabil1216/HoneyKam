using DRAGINWIN.GATEWAY;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;

namespace DRAGINWIN.WEB.Extensions
{
    // One place that counts an advertisement "click" (the number the owner sees in their profile).
    // A click is a real visitor opening the ad - on the game board or on its product page. Rules:
    //  - the advertiser looking at their own ad doesn't count;
    //  - the same visitor (same browser session) counts once per ad, so repeat opens / refreshes don't pile up;
    //  - one atomic UPDATE so simultaneous visitors never lose a click.
    public static class AdClickCounter
    {
        public static void Count(HttpContext http, DraginwinDbContext db, int adId, int adOwnerId)
        {
            var viewerId = http.Session.GetLoginUser()?.UserId;
            if (viewerId != null && viewerId == adOwnerId) return;

            var key = "adclick:" + adId;
            if (http.Session.GetString(key) != null) return;
            http.Session.SetString(key, "1");

            db.Database.ExecuteSqlInterpolated($"UPDATE Advertisements SET ClickCount = ClickCount + 1 WHERE Id = {adId}");
        }
    }
}
