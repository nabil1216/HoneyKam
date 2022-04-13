using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using DRAGINWIN.ENTITIES.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace DRAGINWIN.GATEWAY
{
    public class Repository<T> : IRepository<T> where T : class
    {
        protected DbContext Db;

        public Repository(DbContext db)
        {
            Db = db;
        }

        protected DbSet<T> Table
        {
            get { return Db.Set<T>(); }
        }

        public bool Add(T entity)
        {
            Table.Add(entity);
            int rowAffected = Db.SaveChanges();
            return rowAffected > 0;
        }

        public bool Add(ICollection<T> entities)
        {
            Table.AddRange(entities);
            int rowAffected = Db.SaveChanges();
            return rowAffected > 0;
        }

        public bool Update(T entity)
        {
            Table.Update(entity);
            return Db.SaveChanges() > 0;
        }

        public bool Update(ICollection<T> entities)
        {
            Table.UpdateRange(entities.ToArray());
            return Db.SaveChanges() > 0;
        }

        public bool Delete(T entity)
        {
            Table.Attach(entity);
            Table.Remove(entity);
            return Db.SaveChanges() > 0;
        }

        public bool Delete(ICollection<T> entities)
        {
            foreach (var entity in entities)
            {
                Table.Attach(entity);
            }
            Table.RemoveRange(entities);
            return Db.SaveChanges() > 0;
        }

        public ICollection<T> GetAll(params Expression<Func<T, object>>[] includes)
        {
            return includes
                .Aggregate(
                   Table.AsNoTracking().AsQueryable(),
                    (current, include) => current.Include(include)
                ).ToList();
        }

        public ICollection<T> Get(Expression<Func<T, bool>> predicate, params Expression<Func<T, object>>[] includes)
        {
            return includes
              .Aggregate(
                  Table.AsNoTracking().AsQueryable(),
                  (current, include) => current.Include(include),
                 c => c.Where(predicate)
              ).ToList();
        }

        public T GetFirstOrDefault(Expression<Func<T, bool>> predicate, params Expression<Func<T, object>>[] includes)
        {
            return includes
              .Aggregate(
                  Table.AsNoTracking().AsQueryable(),
                  (current, include) => current.Include(include),
                 c => c.FirstOrDefault(predicate)
              );
        }

        public int Count(Expression<Func<T, bool>> predicate, params Expression<Func<T, object>>[] includes)
        {
            return includes
              .Aggregate(
                  Table.AsNoTracking().AsQueryable(),
                  (current, include) => current.Include(include),
                 c => c.Where(predicate).Count()
              );
        }
    }

}
