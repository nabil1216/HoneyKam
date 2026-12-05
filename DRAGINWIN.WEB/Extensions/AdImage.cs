namespace DRAGINWIN.WEB.Extensions
{
    // An advertisement's image is normally a file we store under /Uploads/Advertisement/. It may also be a
    // full web address (https://...), which is used as it is.
    public static class AdImage
    {
        public static string Url(string imageFile)
        {
            if (string.IsNullOrEmpty(imageFile)) return null;
            return imageFile.StartsWith("http://", System.StringComparison.OrdinalIgnoreCase) || imageFile.StartsWith("https://", System.StringComparison.OrdinalIgnoreCase)
                ? imageFile
                : "/Uploads/Advertisement/" + imageFile;
        }
    }
}
