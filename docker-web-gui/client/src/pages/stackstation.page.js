import React from 'react';
import { Pane } from 'evergreen-ui';
import StackstationNavBar from '../components/StackstationNavBar';
import StackstationConfigForm from '../components/StackstationConfigForm';
import StackstationLogSheet from '../components/StackstationLogSheet';

import { connect } from 'react-redux';

class StackstationPage extends React.PureComponent {
  render() {
    return (
      <Pane>
        <StackstationNavBar />
        <StackstationConfigForm />
        <StackstationLogSheet />
      </Pane>
    );
  }
}

export default connect(null, null)(StackstationPage);
