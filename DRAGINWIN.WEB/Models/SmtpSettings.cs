namespace DRAGINWIN.WEB.Models
{
    public class SmtpSettings
    {
        public string Host { get; set; }
        public int Port { get; set; }
        public bool EnableSsl { get; set; }
        public bool UseDefaultCredentials { get; set; }
        public string SenderEmail { get; set; }
        public string SenderName { get; set; }

        // Not stored in appsettings.json - supply via `dotnet user-secrets` in dev
        // or the Smtp__Password environment variable in production.
        public string Password { get; set; }
    }
}
