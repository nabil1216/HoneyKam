using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using DRAGINWIN.ENTITIES;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Newtonsoft.Json.Linq;

namespace DRAGINWIN.WEB.Services
{
    public enum LiveState
    {
        /// <summary>Couldn't tell (offline, blocked, video missing): never blocks or hides anything.</summary>
        Unknown,
        Live,
        /// <summary>A scheduled stream that hasn't started yet.</summary>
        Upcoming,
        /// <summary>Was a live stream, has finished (YouTube then keeps it as a recording).</summary>
        Ended,
        /// <summary>An ordinary uploaded video, never a live stream.</summary>
        Recorded,
    }

    // Tells a YouTube live stream from a recording (the main channel has to be live). With a YouTube Data API key (config
    // "YouTube:ApiKey", e.g. env var YouTube__ApiKey) it asks the official API; without one - or if
    // the API fails - it reads the watch page's own live flags. Results are cached briefly so a
    // busy page doesn't re-ask YouTube for every visitor.
    public class LiveCheckService
    {
        private static readonly Regex Bool = new Regex("\"(isLiveContent|isLiveNow)\":(true|false)", RegexOptions.Compiled);
        private readonly IHttpClientFactory _http;
        private readonly IMemoryCache _cache;
        private readonly string _apiKey;

        public LiveCheckService(IHttpClientFactory http, IMemoryCache cache, IConfiguration config)
        {
            _http = http;
            _cache = cache;
            _apiKey = config["YouTube:ApiKey"];
        }

        private static readonly Regex EmbedId = new Regex(@"youtube\.com/embed/([A-Za-z0-9_-]{11})(?:[?&#/]|$)", RegexOptions.Compiled);

        // Live state of a stored channel. Twitch channels and a YouTube channel's live page are live by
        // nature; a playlist is always a recording; a single video is asked about.
        public async Task<LiveState> StateOfAsync(Videos v)
        {
            if (v.Status == 0) return LiveState.Live;
            var link = v.Link ?? "";
            if (link.Contains("/embed/videoseries")) return LiveState.Recorded;
            if (link.Contains("/embed/live_stream")) return LiveState.Live;
            var m = EmbedId.Match(link);
            return m.Success ? await YouTubeAsync(m.Groups[1].Value) : LiveState.Unknown;
        }

        // Ids of the MAIN channels (among these) that are no longer live: their stream ended, or they
        // are a recording. A main channel has to be live; the owner's other channels may be recorded.
        // A check that can't tell (Unknown) never demotes anything.
        public async Task<HashSet<int>> MainEndedAsync(IEnumerable<Videos> videos)
        {
            var mains = videos.Where(v => v.PrimaryStatus == 1).ToList();
            var results = await Task.WhenAll(mains.Select(async v => (v.Id, State: await StateOfAsync(v))));
            return results.Where(r => r.State == LiveState.Ended || r.State == LiveState.Recorded).Select(r => r.Id).ToHashSet();
        }

        public async Task<LiveState> YouTubeAsync(string videoId)
        {
            if (string.IsNullOrEmpty(videoId)) return LiveState.Unknown;

            var key = "yt-live:" + videoId;
            if (_cache.TryGetValue(key, out LiveState cached)) return cached;

            var state = LiveState.Unknown;
            if (!string.IsNullOrEmpty(_apiKey))
            {
                state = await ViaApiAsync(videoId);
            }
            if (state == LiveState.Unknown)
            {
                state = await ViaPageAsync(videoId);
            }

            // live / scheduled streams change soon; finished ones and recordings don't
            var ttl = state switch
            {
                LiveState.Live => TimeSpan.FromMinutes(2),
                LiveState.Upcoming => TimeSpan.FromMinutes(2),
                LiveState.Unknown => TimeSpan.FromSeconds(30),
                _ => TimeSpan.FromHours(6),
            };
            _cache.Set(key, state, ttl);
            return state;
        }

        private async Task<LiveState> ViaApiAsync(string videoId)
        {
            try
            {
                using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(4));
                var url = "https://www.googleapis.com/youtube/v3/videos?part=snippet,liveStreamingDetails&id="
                    + Uri.EscapeDataString(videoId) + "&key=" + Uri.EscapeDataString(_apiKey);
                using var resp = await _http.CreateClient("").GetAsync(url, cts.Token);
                if (!resp.IsSuccessStatusCode) return LiveState.Unknown;
                var item = JObject.Parse(await resp.Content.ReadAsStringAsync())["items"]?[0];
                if (item == null) return LiveState.Unknown;

                switch ((string)item["snippet"]?["liveBroadcastContent"])
                {
                    case "live": return LiveState.Live;
                    case "upcoming": return LiveState.Upcoming;
                }
                // "none": a finished stream still has liveStreamingDetails; an upload has none
                return item["liveStreamingDetails"] != null ? LiveState.Ended : LiveState.Recorded;
            }
            catch
            {
                return LiveState.Unknown;
            }
        }

        private async Task<LiveState> ViaPageAsync(string videoId)
        {
            try
            {
                using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
                var client = _http.CreateClient("");
                using var req = new HttpRequestMessage(HttpMethod.Get, "https://www.youtube.com/watch?v=" + Uri.EscapeDataString(videoId));
                req.Headers.TryAddWithoutValidation("User-Agent", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36");
                req.Headers.TryAddWithoutValidation("Accept-Language", "en-US,en;q=0.9");
                using var resp = await client.SendAsync(req, cts.Token);
                if (!resp.IsSuccessStatusCode) return LiveState.Unknown;
                var html = await resp.Content.ReadAsStringAsync();

                // the first isLiveContent is the video's own (videoDetails comes before related videos)
                var liveContent = Bool.Match(html);
                if (!liveContent.Success || liveContent.Groups[1].Value != "isLiveContent") return LiveState.Unknown;
                if (liveContent.Groups[2].Value == "false") return LiveState.Recorded;

                // a live stream's own details sit in liveBroadcastDetails
                var at = html.IndexOf("\"liveBroadcastDetails\":{", StringComparison.Ordinal);
                if (at < 0) return LiveState.Unknown;
                var segment = html.Substring(at, Math.Min(700, html.Length - at));
                if (segment.Contains("\"isLiveNow\":true")) return LiveState.Live;
                if (segment.Contains("\"endTimestamp\"")) return LiveState.Ended;
                return LiveState.Upcoming;
            }
            catch
            {
                return LiveState.Unknown;
            }
        }
    }
}
