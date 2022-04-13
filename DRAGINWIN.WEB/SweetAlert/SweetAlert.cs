namespace DRAGINWIN.WEB.SweetAlert
{
    public class SweetAlert
    {
        public ENTITIES.SweetAlert.SweetAlert Save()
        {
            ENTITIES.SweetAlert.SweetAlert sweetAlert = new ENTITIES.SweetAlert.SweetAlert()
            {
                Category = "success",
                Title = "Save",
                Message = "Save Successfully",
            };
            
            return sweetAlert;
        }
        public ENTITIES.SweetAlert.SweetAlert Update()
        {
            ENTITIES.SweetAlert.SweetAlert sweetAlert = new ENTITIES.SweetAlert.SweetAlert()
            {
                Category = "success",
                Title = "Update",
                Message = "Update Successfully",
            };
            return sweetAlert;
        }
        public ENTITIES.SweetAlert.SweetAlert Delete()
        {
            ENTITIES.SweetAlert.SweetAlert sweetAlert = new ENTITIES.SweetAlert.SweetAlert()
            {
                Category = "success",
                Title = "Delete",
                Message = "Delete SuccessFully",
            };
            return sweetAlert;
        }

        public ENTITIES.SweetAlert.SweetAlert Existing()
        {
            ENTITIES.SweetAlert.SweetAlert sweetAlert = new ENTITIES.SweetAlert.SweetAlert()
            {
                Category = "warning",
                Title = "Warning",
                Message = "Data Exits Already!!",
            };
            return sweetAlert;
        }
        public ENTITIES.SweetAlert.SweetAlert Error()
        {
            ENTITIES.SweetAlert.SweetAlert sweetAlert = new ENTITIES.SweetAlert.SweetAlert()
            {
                Category = "error",
                Title = "Warning",
                Message = "Please try again Later",
            };
            return sweetAlert;
        }
        public ENTITIES.SweetAlert.SweetAlert LoginError()
        {
            ENTITIES.SweetAlert.SweetAlert sweetAlert = new ENTITIES.SweetAlert.SweetAlert()
            {
                Category = "warning",
                Title = "Warning",
                Message = "UserName or Password Incorrect !! Please try Again",
            };
            return sweetAlert;
        }

    }
}
