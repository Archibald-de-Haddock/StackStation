import { request } from '../../utilities/request';
import { OPENBTS_2G, OPENBTS_3G, SRSRAN_4G, SRSRAN_5G } from '../../constants';

export const START_SERVICE = 'START_SERVICE';
export const STOP_SERVICE = 'STOP_SERVICE';
export const START_SERVICE_SUCCESS = 'START_SERVICE_SUCCESS';
export const STOP_SERVICE_SUCCESS = 'STOP_SERVICE_SUCCESS';
export const START_SERVICE_FAILURE = 'START_SERVICE_FAILURE';
export const STOP_SERVICE_FAILURE = 'STOP_SERVICE_FAILURE';

export const SET_SELECTED_CONTAINER = 'SET_SELECTED_CONTAINER';

export const TOGGLE_SIDE_SHEET = 'TOGGLE_SIDE_SHEET';

export const setSelectedContainer = (containerName) => ({
  type: SET_SELECTED_CONTAINER,
  payload: containerName
});

export const START_LOG_POLLING = 'START_LOG_POLLING';
export const STOP_LOG_POLLING = 'STOP_LOG_POLLING';
export const SET_LIVE_LOG = 'SET_LIVE_LOG';

export const UPDATE_CONTAINER_IP = 'UPDATE_CONTAINER_IP';
export const SET_PARAMETERS = 'SET_PARAMETERS';
export const FETCH_PARAMETERS_REQUEST = 'FETCH_PARAMETERS_REQUEST';
export const FETCH_PARAMETERS_SUCCESS = 'FETCH_PARAMETERS_SUCCESS';
export const FETCH_PARAMETERS_FAILURE = 'FETCH_PARAMETERS_FAILURE';
export const APPLY_PARAMETERS_REQUEST = 'APPLY_PARAMETERS_REQUEST';
export const APPLY_PARAMETERS_SUCCESS = 'APPLY_PARAMETERS_SUCCESS';
export const APPLY_PARAMETERS_FAILURE = 'APPLY_PARAMETERS_FAILURE';

/******************
 *                *
 *  Log Actions   *
 *                *
 * ****************/

export const setLiveLog = (containerName, log) => ({
  type: SET_LIVE_LOG,
  meta: { containerId: containerName },
  payload: log,
});

let pollInterval;
let pollingContainer = null; // track which container is being polled

export const startLogPolling = (containerName) => (dispatch, getState) => {
  const { containers } = getState().stackstation;
  const containerData = containers[containerName] || {};

  if (containerData.isPolling || !containerData.serviceRunning) return;

  dispatch({
    type: START_LOG_POLLING,
    meta: { containerId: containerName }
  });

  // Clear any existing interval
  if (pollInterval) clearInterval(pollInterval);

  pollingContainer = containerName;

  pollInterval = setInterval(async () => {
    try {
      // Date.now to prevent caching from browser
      const res = await request(
        'get',
        `stackstation/logs?container=${encodeURIComponent(containerName)}&_=${Date.now()}`,
        {},
        containerData?.ip
      );

      dispatch(setLiveLog(containerName, res.data.log));
    } catch (err) {
      const errorMsg = err?.response?.data?.error || err.message || 'Failed to fetch logs';

      if (errorMsg.includes("Process is not running")) {
        console.warn(`Process not running for ${containerName}, stopping service...`);
        await dispatch(stopService(containerName));
        dispatch(stopLogPolling(containerName));
      }

      console.error('Polling error:', errorMsg);
    }
  }, 5000);
};

export const stopLogPolling = (containerName) => (dispatch, getState) => {
  // Only stop if we’re stopping the container currently being polled
  if (pollInterval && pollingContainer === containerName) {
    clearInterval(pollInterval);
    pollInterval = undefined;
    pollingContainer = null;
  }

  dispatch({
    type: STOP_LOG_POLLING,
    meta: { containerId: containerName }
  });
};

/************************
 *                      *
 *  Parameters Actions  *
 *                      *
 * **********************/

export const toggleSideSheet = () => ({
  type: TOGGLE_SIDE_SHEET,
});

export const setParameters = (containerName, parameters) => ({
  type: SET_PARAMETERS,
  meta: { containerId: containerName },
  payload: parameters
});

export const updateContainerIP = (containerName, ip) => {
  return (dispatch, getState) => {
    const { stackstation } = getState();
    const containers = stackstation?.containers;

    // Check if service is running for this container
    if (containers?.[containerName]?.serviceRunning) {
      const errorMsg = 'Please stop the service before updating the IP';
      console.error(errorMsg);
      return { success: false, error: errorMsg };
    }
    dispatch({
      type: UPDATE_CONTAINER_IP,
      meta: { containerId: containerName },
      payload: ip
    });
    return { success: true };
  };
}

export const applyParameters = (containerName, paramsInput) => {
  return async (dispatch, getState) => {
    dispatch({ type: APPLY_PARAMETERS_REQUEST, meta: { containerId: containerName } });

    // Check for service running condition before applying parameters
    const { containers } = getState().stackstation;
    const containerData = containers?.[containerName];
    if (
      (containerName === SRSRAN_4G || containerName === SRSRAN_5G) &&
      containerData?.serviceRunning
    ) {
      const errorMsg = 'Please stop the service before updating parameters';
      dispatch({
        type: APPLY_PARAMETERS_FAILURE,
        payload: { error: errorMsg },
        meta: { containerId: containerName }
      });
      return { success: false, error: errorMsg };
    }

    try {
      await request(
        'post',
        "stackstation/parameters",
        { ...paramsInput, containerId: containerName },
        containerData?.ip

      );
      dispatch({ type: APPLY_PARAMETERS_SUCCESS, meta: { containerId: containerName }, payload: paramsInput });
      return { success: true };
    } catch (error) {
      const errorMsg = error?.response?.data?.error || error.message || 'Failed apply parameters';
      dispatch({ type: APPLY_PARAMETERS_FAILURE, payload: { error: errorMsg }, meta: { containerId: containerName } });
      return { success: false, error: errorMsg };
    }
  };
};

const fetchParameters = (containerName) => {
  return async (dispatch, getState) => {
    dispatch({ type: FETCH_PARAMETERS_REQUEST, meta: { containerId: containerName } });
    const { containers } = getState().stackstation;
    const containerData = containers?.[containerName];

    try {
      // Date.now() to prevent caching
      const response = await request(
        'get',
        `stackstation/parameters?containerName=${encodeURIComponent(containerName)}&_=${Date.now()}`,
        {},
        containerData?.ip
      );
      //console.log(JSON.stringify(response.data, null, 2));

      dispatch({
        type: FETCH_PARAMETERS_SUCCESS,
        meta: { containerId: containerName },
        payload: response.data.parameters
      });

      return { success: true, parameters: response.data.parameters };
    } catch (error) {
      const errorMsg = error?.response?.data?.error || error.message || 'Failed to fetch parameters';
      dispatch({
        type: FETCH_PARAMETERS_FAILURE,
        payload: { error: errorMsg },
        meta: { containerId: containerName }
      });
      return { success: false, error: errorMsg };
    }
  };
};

/****************************
 *                          *
 *  Process/Service Actions *
 *                          *
 * **************************/

export const startService = (containerName) => {
  console.log('Requesting service start for:', containerName);
  return async (dispatch, getState) => {
    dispatch({
      type: START_SERVICE,
      meta: { containerId: containerName },
      payload: {}
    });
    const { containers } = getState().stackstation;
    const containerData = containers?.[containerName];

    try {
      await request(
        'post',
        'stackstation/service',
        {
          containerId: containerName,
          status: 'start'
        },
        containerData?.ip
      );

      dispatch({
        type: START_SERVICE_SUCCESS,
        meta: { containerId: containerName },
        payload: { error: null }
      });

      // Now fetch updated parameters after service start
      const fetchResult = await dispatch(fetchParameters(containerName));
      if (!fetchResult.success) {
        console.warn(`Service started but failed to fetch parameters: ${fetchResult.error}`);
      }

      return { success: true };
    } catch (error) {
      console.warn(`Service start failed`);
      const errorMsg = error?.response?.data?.error || error.message || 'Failed to start service';

      dispatch({
        type: START_SERVICE_FAILURE,
        meta: { containerId: containerName },
        payload: { error: errorMsg }
      });

      return { success: false, error: errorMsg };
    }
  };
};

export const stopService = (containerName) => {
  return async (dispatch, getState) => {
    dispatch({
      type: STOP_SERVICE,
      meta: { containerId: containerName },
      payload: {}
    });
    const { containers } = getState().stackstation;
    const containerData = containers?.[containerName];

    try {
      await request(
        'post',
        "stackstation/service",
        {
          containerId: containerName,
          status: "stop"
        },
        containerData?.ip
      );

      dispatch({
        type: STOP_SERVICE_SUCCESS,
        meta: { containerId: containerName },
        payload: { error: null }
      });

      return { success: true };
    } catch (error) {
      console.warn(`Service stop failed`);
      const errorMsg = error?.response?.data?.error || error.message || 'Failed to start service';

      dispatch({
        type: STOP_SERVICE_FAILURE,
        meta: { containerId: containerName },
        payload: { error: errorMsg }
      });

      return { success: false, error: errorMsg };
    }
  };
};

