using System;
using System.Net;
using System.Text.RegularExpressions;

namespace DRAGINWIN.WEB
{
    // Turns whatever a person pastes into the "add channel" box into the exact
    // value the site stores: YouTube -> https://www.youtube.com/embed/..., Twitch -> the
    // bare channel name (that is what ClientApp/video's embedUrl() expects, see
    // ProfileController). Accepts normal links, short links, Shorts/live links,
    // playlists, a channel's live page, a bare Twitch name, or a whole <iframe> embed code.
    public class ChannelLinkResult
    {
        public bool Ok { get; set; }
        public int Status { get; set; }          // 0 = Twitch, 1 = YouTube (same as Videos.Status)
        public string Kind { get; set; }         // youtube-video | youtube-live-channel | youtube-playlist | twitch
        public string Link { get; set; }         // what gets stored
        public string VideoId { get; set; }      // youtube-video only (used to look up a title)
        public string Detected { get; set; }     // short human label, e.g. "YouTube video"
        public string Message { get; set; }      // why it failed (Ok == false)
        public string SuggestedTitle { get; set; }
    }

    public static class ChannelLinkParser
    {
        private static readonly Regex VideoId = new Regex(@"^[A-Za-z0-9_-]{11}$", RegexOptions.Compiled);
        private static readonly Regex ChannelId = new Regex(@"^UC[A-Za-z0-9_-]{20,24}$", RegexOptions.Compiled);
        private static readonly Regex PlaylistId = new Regex(@"^[A-Za-z0-9_-]{10,60}$", RegexOptions.Compiled);
        private static readonly Regex TwitchName = new Regex(@"^[A-Za-z0-9_]{3,25}$", RegexOptions.Compiled);
        private static readonly Regex IframeSrc = new Regex(@"<iframe[^>]*?\bsrc\s*=\s*[""']([^""']+)[""']", RegexOptions.IgnoreCase | RegexOptions.Compiled);

        public static ChannelLinkResult Parse(string input)
        {
            if (string.IsNullOrWhiteSpace(input))
                return Fail("Paste a YouTube or Twitch link above.");

            var s = input.Trim();

            if (s.IndexOf("<iframe", StringComparison.OrdinalIgnoreCase) >= 0)
            {
                var m = IframeSrc.Match(s);
                if (!m.Success) return Fail("Couldn't find a link inside that embed code.");
                s = WebUtility.HtmlDecode(m.Groups[1].Value).Trim();
            }

            // A bare word is a Twitch channel name (what the site stores for Twitch).
            if (TwitchName.IsMatch(s))
                return TwitchOk(s);

            if (s.StartsWith("//")) s = "https:" + s;
            if (!Regex.IsMatch(s, @"^[a-z][a-z0-9+.-]*://", RegexOptions.IgnoreCase) && s.Contains(".") && !s.Contains(" "))
                s = "https://" + s;

            if (!Uri.TryCreate(s, UriKind.Absolute, out var uri) || (uri.Scheme != "http" && uri.Scheme != "https"))
                return Fail("That doesn't look like a link. Paste a YouTube or Twitch link, or the embed code.");

            var host = uri.Host.ToLowerInvariant();
            if (host.StartsWith("www.")) host = host.Substring(4);
            if (host.StartsWith("m.")) host = host.Substring(2);

            if (host == "youtu.be" || host == "youtube.com" || host == "youtube-nocookie.com" || host == "music.youtube.com")
                return ParseYouTube(uri, host);

            if (host == "twitch.tv" || host == "player.twitch.tv" || host == "clips.twitch.tv")
                return ParseTwitch(uri, host);

            return Fail($"Only YouTube and Twitch links work here - this looks like a link from {uri.Host}.");
        }

        private static ChannelLinkResult ParseYouTube(Uri uri, string host)
        {
            var segs = uri.AbsolutePath.Split(new[] { '/' }, StringSplitOptions.RemoveEmptyEntries);
            var query = System.Web.HttpUtility.ParseQueryString(uri.Query);

            string id = null;
            if (host == "youtu.be")
            {
                id = segs.Length > 0 ? segs[0] : null;
            }
            else if (segs.Length > 0)
            {
                switch (segs[0].ToLowerInvariant())
                {
                    case "watch":
                        id = query["v"];
                        if (string.IsNullOrEmpty(id) && !string.IsNullOrEmpty(query["list"]))
                            return PlaylistOk(query["list"]);
                        break;
                    case "embed":
                        if (segs.Length > 1 && segs[1].Equals("live_stream", StringComparison.OrdinalIgnoreCase))
                            return query["channel"] != null && ChannelId.IsMatch(query["channel"])
                                ? LiveChannelOk(query["channel"])
                                : Fail("That YouTube live embed is missing its channel.");
                        if (segs.Length > 1 && segs[1].Equals("videoseries", StringComparison.OrdinalIgnoreCase))
                            return PlaylistOk(query["list"]);
                        id = segs.Length > 1 ? segs[1] : null;
                        break;
                    case "live":
                    case "shorts":
                    case "v":
                        id = segs.Length > 1 ? segs[1] : null;
                        break;
                    case "playlist":
                        return PlaylistOk(query["list"]);
                    case "channel":
                        return segs.Length > 1 && ChannelId.IsMatch(segs[1])
                            ? LiveChannelOk(segs[1])
                            : Fail("That YouTube channel link looks incomplete.");
                    default:
                        if (segs[0].StartsWith("@") || segs[0] == "c" || segs[0] == "user")
                            return Fail("YouTube @name links can't be embedded. Open the live stream and paste its video link instead (or a youtube.com/channel/UC... link).");
                        break;
                }
            }

            if (id != null && VideoId.IsMatch(id))
                return new ChannelLinkResult
                {
                    Ok = true, Status = 1, Kind = "youtube-video", VideoId = id,
                    Link = $"https://www.youtube.com/embed/{id}", Detected = "YouTube video",
                };

            return Fail("Couldn't find a video in that YouTube link.");
        }

        private static ChannelLinkResult LiveChannelOk(string channelId) => new ChannelLinkResult
        {
            Ok = true, Status = 1, Kind = "youtube-live-channel",
            Link = $"https://www.youtube.com/embed/live_stream?channel={channelId}", Detected = "YouTube channel (plays its live stream)",
        };

        private static ChannelLinkResult PlaylistOk(string list) =>
            !string.IsNullOrEmpty(list) && PlaylistId.IsMatch(list)
                ? new ChannelLinkResult { Ok = true, Status = 1, Kind = "youtube-playlist", Link = $"https://www.youtube.com/embed/videoseries?list={list}", Detected = "YouTube playlist" }
                : Fail("Couldn't find the playlist in that link.");

        private static ChannelLinkResult ParseTwitch(Uri uri, string host)
        {
            var query = System.Web.HttpUtility.ParseQueryString(uri.Query);
            if (host == "clips.twitch.tv")
                return Fail("Twitch clips can't be used - paste the channel link (twitch.tv/name).");
            if (host == "player.twitch.tv")
            {
                if (!string.IsNullOrEmpty(query["video"]))
                    return Fail("Twitch recorded videos can't be used - paste the channel link (twitch.tv/name).");
                return !string.IsNullOrEmpty(query["channel"]) && TwitchName.IsMatch(query["channel"])
                    ? TwitchOk(query["channel"])
                    : Fail("That Twitch embed is missing its channel name.");
            }

            var segs = uri.AbsolutePath.Split(new[] { '/' }, StringSplitOptions.RemoveEmptyEntries);
            if (segs.Length == 0) return Fail("Add the channel name: twitch.tv/name");
            var first = segs[0];
            if (first.Equals("videos", StringComparison.OrdinalIgnoreCase) || first.Equals("directory", StringComparison.OrdinalIgnoreCase))
                return Fail("Paste a channel link (twitch.tv/name), not a Twitch video or directory page.");
            return TwitchName.IsMatch(first) ? TwitchOk(first) : Fail("Couldn't find the channel name in that Twitch link.");
        }

        private static ChannelLinkResult TwitchOk(string name) => new ChannelLinkResult
        {
            Ok = true, Status = 0, Kind = "twitch", Link = name, Detected = $"Twitch channel \"{name}\"", SuggestedTitle = name,
        };

        private static ChannelLinkResult Fail(string message) => new ChannelLinkResult { Ok = false, Message = message };
    }
}
