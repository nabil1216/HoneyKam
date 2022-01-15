using DRAGINWIN.Entity;
using DRAGINWIN.Manager;
using System;
using System.Collections.Generic;
using System.Data.Entity;
using System.Linq;
using System.Security.Cryptography;
using System.Text;

namespace DRAGINWIN.Service
{
    public class UserService: IUserManager
    {
        DbContext _context;

        public UserService(DbContext context)
        {
            _context = context;
        }

        public List<User> GetAllUser()
        {
            List<User> k = _context.Set<User>().ToList();
            return k;
        }

        public bool Insert(User e)
        {
            //e.DOB = Convert.ToDateTime(e.DOB);
           e.CreateDate = DateTime.Now;
            e.DOB = "";

            e.Password = CalculateMD5Hash(e.Password);
            if (_context.Set<User>().Add(e) == e)
            {

                _context.SaveChanges();
                return true;
            }
            else
                return false;
        }

        public bool GetUniqueEmail(string k)
        {
            User member = _context.Set<User>().Where(i => i.Email == k).SingleOrDefault();
            if (member != null)
            {
                return false;
            }
            else
            {
                return true;
            }
        }



        public bool GetUniqueUsername(string k)
        {
            User member = _context.Set<User>().Where(i => i.UserName == k).SingleOrDefault();
            if (member != null)
            {
                return false;
            }
            else
            {
                return true;
            }
        }


        //public bool UpdateEmployee(User kpi)
        //{
        //   // kpi.CreateDate = DateTime.Now;
        //    if (_context.Set<User>().Any(e => e.EmployeeId == kpi.EmployeeId))
        //    {
        //        _context.Set<User>().Attach(kpi);
        //        _context.Entry(kpi).State = EntityState.Modified;
        //        _context.SaveChanges();
        //        return true;
        //    }
        //    else
        //        return false;
        //}

    ///MD5 hash Calculate    https://lonewolfonline.net/generate-md5-hash-string/
        string CalculateMD5Hash(string input)
        {
            MD5 md5 = System.Security.Cryptography.MD5.Create();
            byte[] inputBytes = System.Text.Encoding.ASCII.GetBytes(input);
            byte[] hash = md5.ComputeHash(inputBytes);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < hash.Length; i++)
            {
                sb.Append(hash[i].ToString("X2"));
            }
            return sb.ToString();
        }



        public bool InsertDepartment(User e)
        {
            e.Password = CalculateMD5Hash(e.Password);
            if (_context.Set<User>().Add(e) == e)
            {

                _context.SaveChanges();
                return true;
            }
            else
                return false;
            // return true;
        }
        public List<User> getAllDepartment()
        {

            List<User> k = _context.Set<User>().ToList();
            return k;
        }

        public User Login(User user)
        {
            string k = CalculateMD5Hash(user.Password);

            var member = _context.Set<User>().Where(i => i.Email == user.Email && i.Password == k).SingleOrDefault();


            if (member != null)
            {
                return member;
            }
            else
                member = null;
            return member;
        }


        //public bool UpdateDepartment(Department kpi)
        //{
        //    kpi.CreateDate = DateTime.Now;
        //    if (_context.Set<Department>().Any(e => e.DepartmentId == kpi.DepartmentId))
        //    {
        //        _context.Set<Department>().Attach(kpi);
        //        _context.Entry(kpi).State = EntityState.Modified;
        //        _context.SaveChanges();
        //        return true;
        //    }
        //    else
        //        return false;
        //}


        //public bool DeleteDepartment(int KPIin)
        //{
        //    var KPIIndicator = _context.Set<Department>().Where(i => i.DepartmentId == KPIin).SingleOrDefault();
        //    /// 

        //    if (KPIIndicator != null)
        //    {
        //        _context.Set<Department>().Remove(KPIIndicator);
        //        _context.SaveChanges();
        //    }
        //    return true;
        //}


       
        public int VerifyEmail(string email)
        {
            User member = _context.Set<User>().Where(i => i.Email == email).SingleOrDefault();
            if (member != null)
                {
                    return 1;
                }
                else
                {
                    return 0;
                }
        }

        public int UpdatePassword(User email)
        {

            User member = _context.Set<User>().Where(i => i.Email == email.Email).SingleOrDefault();
            member.Password = CalculateMD5Hash(email.Password);
          //  member.Password = email.Password;
            _context.Set<User>().Attach(member);
            _context.Entry(member).State = EntityState.Modified;
            _context.SaveChanges();

            if (member != null)
            {
                return 1;
            }
            else
            {
                return 0;
            }

        }

        public int Update(User email)
        {

            User member = _context.Set<User>().Where(i => i.Email == email.Email).SingleOrDefault();

            member.UserName = email.UserName;
            member.DOB = email.DOB;
            member.Gender = email.Gender;
            member.FirstName = email.FirstName;
            member.Lastname = email.Lastname;
            member.ShipTo = email.ShipTo;
            member.Ext = email.Ext;
            member.Number = email.Number;
            member.City = email.City;
            member.Street = email.Street;
            member.Zip = email.Zip;
            //  member.Password = email.Password;
            _context.Set<User>().Attach(member);
            _context.Entry(member).State = EntityState.Modified;
            _context.SaveChanges();

            if (member != null)
            {
                return 1;
            }
            else
            {
                return 0;
            }
        }
    }
}
