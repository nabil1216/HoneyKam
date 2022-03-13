using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Data;
using System.Data.SqlClient;
using System.Linq;
using System.Threading.Tasks;

namespace DRAGINWIN.GATEWAY
{
    public abstract class RepositoryBase : ConnectionGateway
    {

        public RepositoryBase() : base()
        {
        }

        #region Select
        protected async Task<T> GetEntity<T>(string query, IDictionary<string, string> parameters = null)
        {
            try
            {
                Connection.Open();
                Command.CommandText = query;
                Command.Parameters.Clear();
                if (parameters != null)
                {
                    List<string> listOfKeys = parameters.Keys.ToList();
                    foreach (var key in listOfKeys)
                    {
                        Command.Parameters.AddWithValue(key, parameters[key]);
                    }
                }

                var reader = await Command.ExecuteReaderAsync();

                var columns = Enumerable.Range(0, reader.FieldCount).Select(reader.GetName).ToList();
                T entity = default(T);

                if (reader.HasRows)
                {
                    entity = (T)Activator.CreateInstance(typeof(T));

                    reader.Read();
                    foreach (var column in columns)
                    {
                        var prop = typeof(T).GetProperty(column);
                        prop.SetValue(entity, reader[column]);
                    }
                }
                reader.Close();
                return entity;

            }
            catch (Exception ex)
            {
                throw new Exception(ex.Message);
            }
            finally
            {
                if (Connection != null && Connection.State != ConnectionState.Closed)
                {
                    Connection.Close();
                }
            }
        }

        protected async Task<IList<T>> GetEntities<T>(string query, IDictionary<string, string> parameters = null)
        {
            try
            {
                Connection.Open();
                Command.CommandText = query;
                Command.Parameters.Clear();
                if (parameters != null)
                {
                    List<string> listOfKeys = parameters.Keys.ToList();
                    foreach (var key in listOfKeys)
                    {
                        Command.Parameters.AddWithValue(key, parameters[key]);
                    }
                }

                var reader = await Command.ExecuteReaderAsync();
                List<T> entities = new List<T>();

                var columns = Enumerable.Range(0, reader.FieldCount).Select(reader.GetName).ToList();
                while (reader.Read())
                {
                    T entity = (T)Activator.CreateInstance(typeof(T));
                    foreach (var column in columns)
                    {
                        var prop = typeof(T).GetProperty(column);
                        prop.SetValue(entity, reader[column]);
                    }
                    entities.Add(entity);
                }
                reader.Close();
                return entities;

            }
            catch (Exception ex)
            {
                throw new Exception(ex.Message);
            }
            finally
            {
                if (Connection != null && Connection.State != ConnectionState.Closed)
                {
                    Connection.Close();
                }
            }
        }


        // Work on progress
        protected async Task<IList<Dictionary<string, string>>> GetEntities(string query)
        {
            try
            {
                Connection.Open();
                Command.CommandText = query;
                var reader = await Command.ExecuteReaderAsync();

                var columns = Enumerable.Range(0, reader.FieldCount).Select(reader.GetName).ToList();
                List<Dictionary<string, string>> entities = new List<Dictionary<string, string>>();

                while(reader.Read())
                {
                    Dictionary<string, string> entity = new Dictionary<string, string>();
                    foreach(var column in columns)
                    {
                        entity.Add(column, reader[column].ToString());
                    }
                    entities.Add(entity);
                }
                reader.Close();
                return entities;

            }
            finally
            {
                if (Connection != null && Connection.State != ConnectionState.Closed)
                {
                    Connection.Close();
                }
            }
        }

        #endregion

        #region Insert
        protected async Task<int> InsertGetIdAsync(string query, IDictionary<string, string> parameters = null)
        {
            try
            {
                Connection.Open();
                Command.CommandText = query + ";SELECT SCOPE_IDENTITY() as LastId";
                Command.Parameters.Clear();
                if (parameters != null)
                {
                    List<string> listOfKeys = parameters.Keys.ToList();
                    foreach (var key in listOfKeys)
                    {
                        Command.Parameters.AddWithValue(key, parameters[key]);
                    }
                }
                var reader = await Command.ExecuteReaderAsync();
                int lastId = -1;
                if (reader.HasRows)
                {
                    reader.Read();
                    lastId = Convert.ToInt32(reader["LastId"]);
                }
                reader.Close();
                return lastId;
            }
            catch (Exception ex)
            {
                throw new Exception(ex.Message);
            }
            finally
            {
                if (Connection != null && Connection.State != ConnectionState.Closed)
                {
                    Connection.Close();
                }
            }
        }
        protected async Task<int> InsertAsync(string query, IDictionary<string, string> parameters = null)
        {
            try
            {
                Connection.Open();
                Command.CommandText = query;
                Command.Parameters.Clear();
                if (parameters != null)
                {
                    List<string> listOfKeys = parameters.Keys.ToList();
                    foreach (var key in listOfKeys)
                    {
                        Command.Parameters.AddWithValue(key, parameters[key]);
                    }
                }
                var rowAffected = await Command.ExecuteNonQueryAsync();
                return rowAffected;
            }
            catch (Exception ex)
            {
                throw new Exception(ex.Message);
            }
            finally
            {
                if (Connection != null && Connection.State != ConnectionState.Closed)
                {
                    Connection.Close();
                }
            }
        }


        #endregion

        #region Update
        protected async Task UpdateAsync(string query, IDictionary<string, string> parameters = null)
        {
            try
            {
                Command.CommandText = query;
                Command.Parameters.Clear();
                if (parameters != null)
                {
                    List<string> listOfKeys = parameters.Keys.ToList();
                    foreach (var key in listOfKeys)
                    {
                        Command.Parameters.AddWithValue(key, parameters[key]);
                    }
                }

                Connection.Open();
                await Command.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                throw new Exception(ex.Message);
            }
            finally
            {
                if (Connection != null && Connection.State != ConnectionState.Closed)
                {
                    Connection.Close();
                }
            }
        }

        #endregion

        #region Delete
        protected async Task DeleteAsync(string query, IDictionary<string, string> parameters = null)
        {
            try
            {
                Command.CommandText = query;
                Command.Parameters.Clear();
                if (parameters != null)
                {
                    List<string> listOfKeys = parameters.Keys.ToList();
                    foreach (var key in listOfKeys)
                    {
                        Command.Parameters.AddWithValue(key, parameters[key]);
                    }
                }


                Connection.Open();
                await Command.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                throw new Exception(ex.Message);
            }
            finally
            {
                if (Connection != null && Connection.State != ConnectionState.Closed)
                {
                    Connection.Close();
                }
            }
        }
        #endregion
    }
}
