import {
  START_SERVICE,
  STOP_SERVICE,
  START_SERVICE_SUCCESS,
  STOP_SERVICE_SUCCESS,
  START_SERVICE_FAILURE,
  STOP_SERVICE_FAILURE,
  TOGGLE_SIDE_SHEET,
  SET_SELECTED_CONTAINER,
  START_LOG_POLLING,
  STOP_LOG_POLLING,
  SET_LIVE_LOG,
  SET_PARAMETERS,
  UPDATE_CONTAINER_IP,
  FETCH_PARAMETERS_REQUEST,
  FETCH_PARAMETERS_SUCCESS,
  FETCH_PARAMETERS_FAILURE,
  APPLY_PARAMETERS_REQUEST,
  APPLY_PARAMETERS_SUCCESS,
  APPLY_PARAMETERS_FAILURE
} from '../actions/stackstation.action';

const defaultContainerState = {
  serviceLoading: false,
  serviceRunning: false,
  error: null,
  liveLog: {},
  isPolling: false,
  ip: "localhost",
  parameters: {
    mcc: '',
    mnc: '',
    arfnc: '',
    tx_gain: '',
    rx_gain: '',
    loading: false
  }
};

const initialState = {
  selectedContainer: '',
  isShowingSideSheet: false,
  containers: {}
};

function updateContainer(state, containerId, updates) {
  const existing = state.containers[containerId]
    ? state.containers[containerId]
    : { ...defaultContainerState };

  return {
    ...state.containers,
    [containerId]: {
      ...existing,
      ...updates
    }
  };
}

export default function stackstationReducer(state = initialState, action) {
  const containerId = action.meta?.containerId;

  const containerActions = new Set([
    START_SERVICE,
    STOP_SERVICE,
    START_SERVICE_SUCCESS,
    STOP_SERVICE_SUCCESS,
    START_SERVICE_FAILURE,
    STOP_SERVICE_FAILURE,
    SET_LIVE_LOG,
    START_LOG_POLLING,
    UPDATE_CONTAINER_IP,
    FETCH_PARAMETERS_REQUEST,
    FETCH_PARAMETERS_SUCCESS,
    FETCH_PARAMETERS_FAILURE,
    APPLY_PARAMETERS_REQUEST,
    APPLY_PARAMETERS_SUCCESS,
    APPLY_PARAMETERS_FAILURE
  ]);

  if (containerActions.has(action.type) && !containerId) {
    console.warn(`Action "${action.type}" missing containerId`);
    return state;
  }

  switch (action.type) {
    case START_SERVICE:
    case STOP_SERVICE:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          serviceLoading: true,
          error: null,
        }),
      };

    case START_SERVICE_SUCCESS:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          serviceRunning: true,
          serviceLoading: false,
        }),
      };

    case STOP_SERVICE_SUCCESS:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          serviceRunning: false,
          serviceLoading: false,
        }),
      };

    case START_SERVICE_FAILURE:
    case STOP_SERVICE_FAILURE:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          serviceLoading: false,
          error: action.payload?.error ?? 'Unknown Error',
        }),
      };
    case SET_PARAMETERS:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          parameters: {
            ...state.containers[containerId].parameters,
            ...action.payload
          }
        })
      };
    case UPDATE_CONTAINER_IP:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          ip: action.payload
        }),
      };
    case FETCH_PARAMETERS_REQUEST:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          parameters: {
            ...state.containers[containerId]?.parameters,
            loading: true
          }
        })
      };

    case FETCH_PARAMETERS_SUCCESS:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          parameters: {
            ...state.containers[containerId]?.parameters,
            ...action.payload,
            loading: false
          },
          error: null
        })
      };

    case FETCH_PARAMETERS_FAILURE:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          parameters: {
            ...state.containers[containerId]?.parameters,
            loading: false
          },
          error: action.payload?.error ?? 'Unknown error'
        })
      };

    case APPLY_PARAMETERS_REQUEST:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          loading: true
        })
      };

    case APPLY_PARAMETERS_SUCCESS:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          loading: false,
          parameters: action.payload.parameters
        })
      };

    case APPLY_PARAMETERS_FAILURE:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          loading: false,
          error: action.payload?.error ?? 'Unknown Error'
        })
      };

    case SET_LIVE_LOG:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          //liveLog: JSON.parse(JSON.stringify(action.payload))
          liveLog: action.payload
        }),
      };

    case START_LOG_POLLING:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          isPolling: true,
        }),
      };

    case STOP_LOG_POLLING:
      return {
        ...state,
        containers: updateContainer(state, containerId, {
          isPolling: false,
        }),
      };

    case SET_SELECTED_CONTAINER:
      return {
        ...state,
        selectedContainer: action.payload,
        containers: updateContainer(state, action.payload, {}),
      };

    case TOGGLE_SIDE_SHEET:
      return {
        ...state,
        isShowingSideSheet: !state.isShowingSideSheet,
      };

    default:
      return state;
  }
}
