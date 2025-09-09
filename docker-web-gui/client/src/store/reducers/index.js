import { combineReducers } from 'redux'

import stats from './stats.reducer'
import groups from './groups.reducer'
import container from './container.reducer'
import image from './image.reducer'
import cleanup from './cleanUp.reducer'
import stackstation from './stackstation.reducer'

const appReducer = combineReducers({
  stats,
  groups,
  container,
  image,
  cleanup,
  stackstation
})

export default (state, action) => {
  return appReducer(state, action)
}
