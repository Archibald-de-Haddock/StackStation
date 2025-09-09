import axios from 'axios'

export const request = (method, path, data = {}, ip = 'localhost') => {
  const baseUrl = `http://${ip}:3230/api/`;
  const options = {
    method,
    data,
    url: baseUrl + path,
    timeout: 100000,
  }
  console.log('Sending request to', baseUrl + path, 'with data', data);
  return axios(options)
    .then(res => {
      console.log('Response:', res.data);
      return res
    }
    )
    .catch(err => {
      console.error('Request failed:', err);
      throw err
    });
}
