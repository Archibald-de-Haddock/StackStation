import React from 'react';
import PropTypes from 'prop-types';
import { Pane, SegmentedControl, Button, toaster } from 'evergreen-ui';
import StackstationServiceButton from '../components/StackstationServiceButton';

import { bindActionCreators } from 'redux';
import { connect } from 'react-redux';

import {
  setSelectedContainer,
  toggleSideSheet
} from '../store/actions/stackstation.action';

const { OPENBTS_2G, OPENBTS_3G, SRSRAN_4G, SRSRAN_5G } = require("../constants");

const containerOptions = [
  { label: 'OpenBTS_2G', value: OPENBTS_2G },
  { label: 'OpenBTS_3G', value: OPENBTS_3G },
  { label: 'SrsRAN_4G', value: SRSRAN_4G },
  { label: 'SrsRAN_5G', value: SRSRAN_5G }
];

class StackstationNavBar extends React.PureComponent {
  containerSelection() {
    const {
      selectedContainer,
      containers,
      setSelectedContainer,
      toggleSideSheet
    } = this.props;

    return (
      <Pane
        display='flex'
        flexDirection='row'
        gap='10px'
        alignItems='center'
      >
        <SegmentedControl
          width={400}
          height={26}
          options={containerOptions}
          value={selectedContainer}
          onChange={(value) => {
            setSelectedContainer(value);
          }}
        />
        <StackstationServiceButton />
        <div>
          <Button onClick={toggleSideSheet}>
            Change Parameters
          </Button>
        </div>
      </Pane >
    );
  }

  render() {
    return (
      <Pane
        backgroundColor="#f1f1f1"
        display="flex"
        justifyContent="center"
        padding={10}
      >
        {this.containerSelection()}
      </Pane>
    );
  }
}

StackstationNavBar.propTypes = {
  selectedContainer: PropTypes.string.isRequired,
  containers: PropTypes.object.isRequired,
  setSelectedContainer: PropTypes.func.isRequired,
  toggleSideSheet: PropTypes.func.isRequired
};

const mapStateToProps = (state) => ({
  selectedContainer: state.stackstation.selectedContainer,
  containers: state.stackstation.containers
});

const mapDispatchToProps = (dispatch) =>
  bindActionCreators(
    {
      setSelectedContainer,
      toggleSideSheet
    },
    dispatch
  );

export default connect(mapStateToProps, mapDispatchToProps)(StackstationNavBar);
