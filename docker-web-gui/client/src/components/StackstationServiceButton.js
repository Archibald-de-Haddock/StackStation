import React from 'react';
import { Button, Icon, Spinner, toaster } from 'evergreen-ui';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';

import { startService, stopService } from '../store/actions/stackstation.action';

class StackstationServiceButton extends React.PureComponent {
  toggleService = async () => {
    const { selectedContainer, containers, startService, stopService } = this.props;
    const containerState = containers[selectedContainer];
    if (!containerState) {
      toaster.danger(`No state found for ${selectedContainer}`);
      return;
    }
    const { serviceRunning } = containerState;
    console.log('Selected container:', selectedContainer);

    try {
      const result = serviceRunning
        ? await stopService(selectedContainer)
        : await startService(selectedContainer);

      if (result.success) {
        toaster.success(
          serviceRunning
            ? 'Service stopped successfully'
            : 'Service started successfully'
        );
      } else {
        console.log("Failed to start/stop container");
        toaster.danger(result.error || 'Service action failed');
      }
    } catch (err) {
      console.error('Service toggle failed:', err.message);
      toaster.danger(err.message || 'Unexpected error occurred');
    }
  };

  render() {
    const { selectedContainer, containers } = this.props;
    const containerState = containers[selectedContainer];
    if (!containerState) {
      return (
        <Button height={48} width={250} disabled>
          No container
        </Button>
      );
    }
    const { serviceRunning, serviceLoading } = containerState;
    return (
      <Button
        height={48}
        width={250}
        justifyContent="center"
        alignItems="center"
        fontSize={14}
        borderRadius={4}
        appearance={serviceRunning ? 'primary' : 'default'}
        intent={serviceRunning ? 'danger' : 'success'}
        onClick={this.toggleService}
        disabled={serviceLoading}
      >
        {serviceLoading ? (
          <Spinner size={16} marginRight={5} />
        ) : (
          <Icon icon={serviceRunning ? 'stop' : 'play'} marginRight={5} size={14} />
        )}
        {serviceLoading
          ? serviceRunning
            ? 'Stopping...'
            : 'Starting...'
          : serviceRunning
            ? 'Stop Service'
            : 'Start Service'}
      </Button>
    );
  }
}

const mapStateToProps = (state) => ({
  selectedContainer: state.stackstation.selectedContainer,
  containers: state.stackstation.containers,
});

const mapDispatchToProps = (dispatch) =>
  bindActionCreators(
    {
      startService,
      stopService,
    },
    dispatch
  );

export default connect(mapStateToProps, mapDispatchToProps)(StackstationServiceButton);
