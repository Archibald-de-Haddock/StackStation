import React from 'react';
import PropTypes from 'prop-types';
import {
  Pane,
  SideSheet,
  TextInputField,
  Button,
  toaster
} from 'evergreen-ui';
import { connect } from 'react-redux';
import {
  toggleSideSheet,
  applyParameters,
  updateContainerIP
} from '../store/actions/stackstation.action';

import { OPENBTS_2G, SRSRAN_4G, SRSRAN_5G } from '../constants';

class StackstationConfigForm extends React.PureComponent {
  constructor(props) {
    super(props);
    this.state = {
      mcc: '',
      mnc: '',
      arfcn: '',
      tx_gain: '',
      rx_gain: '',
      inputIP: '' // local input for typing before confirmation
    };
  }

  componentDidUpdate(prevProps) {
    const { isShowingSideSheet, selectedContainer, containers } = this.props;

    if (
      (isShowingSideSheet && !prevProps.isShowingSideSheet) ||
      (isShowingSideSheet && prevProps.selectedContainer !== selectedContainer)
    ) {
      const containerState = containers[selectedContainer];
      if (containerState?.parameters) {
        this.setState({
          mcc: containerState.parameters.mcc || '',
          mnc: containerState.parameters.mnc || '',
          arfcn: containerState.parameters.arfcn || '',
          tx_gain: containerState.parameters.tx_gain || '',
          rx_gain: containerState.parameters.rx_gain || '',
          inputIP: containerState.ip || ''
        });
      }
    }
  }

  handleChange = (field) => (e) => {
    this.setState({ [field]: e.target.value });
  };

  handleApply = async () => {
    const { selectedContainer, applyParameters } = this.props;
    const { mcc, mnc, arfcn, tx_gain, rx_gain } = this.state;

    const result = await applyParameters(selectedContainer, { mcc, mnc, arfcn, tx_gain, rx_gain });
    if (result.success) {
      toaster.success('Parameters successfully updated');
    } else {
      toaster.danger(result.error || 'Failed to update parameters');
    }
  };

  handleConfirmIP = () => {
    const { inputIP } = this.state;
    const { selectedContainer, updateContainerIP } = this.props;

    const ipToUse = inputIP.trim() || 'localhost';

    const res = updateContainerIP(selectedContainer, ipToUse);
    if (res.success)
      toaster.success(`${selectedContainer} IP set to: ${ipToUse}`);
    else
      toaster.danger(`${selectedContainer} IP failed: ${res.error}`);

  };

  render() {
    const {
      isShowingSideSheet,
      toggleSideSheet,
      selectedContainer,
      containers
    } = this.props;

    const containerState = containers[selectedContainer];
    if (!containerState) {
      return null;
    }

    const { mcc, mnc, arfcn, tx_gain, rx_gain, inputIP } = this.state;
    const { ip, loading } = containerState;

    const showGainFields = [SRSRAN_4G, SRSRAN_5G].includes(selectedContainer);

    return (
      <SideSheet
        width={500}
        isShown={isShowingSideSheet}
        onCloseComplete={toggleSideSheet}
        containerProps={{
          display: 'flex',
          flex: '1',
          flexDirection: 'column'
        }}
      >
        <Pane
          elevation={1}
          background="tint1"
          padding={20}
          marginTop={16}
          borderRadius={4}
          display="flex"
          flexDirection="column"
          gap={12}
        >
          <Pane display="flex" alignItems="flex-end" gap={8}>
            <TextInputField
              label="Remote IP"
              value={inputIP}
              onChange={this.handleChange('inputIP')}
              placeholder="Leave empty for localhost"
              flex="1"
            />
            <Button
              appearance="primary"
              intent="none"
              onClick={this.handleConfirmIP}
            >
              Confirm IP
            </Button>
          </Pane>

          <Pane>
            <strong>Current IP used: </strong>{ip}
          </Pane>

          <TextInputField
            label="MCC"
            value={mcc}
            onChange={this.handleChange('mcc')}
            placeholder="Ex: 208"
          />
          <TextInputField
            label="MNC"
            value={mnc}
            onChange={this.handleChange('mnc')}
            placeholder="Ex: 01"
          />
          <TextInputField
            label="ARFCN"
            value={arfcn}
            onChange={this.handleChange('arfcn')}
            placeholder="Ex: 75"
          />

          {showGainFields && (
            <>
              <TextInputField
                label="TX Gain"
                value={tx_gain}
                onChange={this.handleChange('tx_gain')}
                placeholder="Ex: 60"
              />
              <TextInputField
                label="RX Gain"
                value={rx_gain}
                onChange={this.handleChange('rx_gain')}
                placeholder="Ex: 30"
              />
            </>
          )}

          <Button
            appearance="primary"
            intent="success"
            isLoading={loading}
            onClick={this.handleApply}
          >
            Apply Parameters
          </Button>
        </Pane>
      </SideSheet>
    );
  }
}

StackstationConfigForm.propTypes = {
  containers: PropTypes.object.isRequired,
  selectedContainer: PropTypes.string.isRequired,
  isShowingSideSheet: PropTypes.bool.isRequired,
  toggleSideSheet: PropTypes.func.isRequired,
  applyParameters: PropTypes.func.isRequired,
  updateContainerIP: PropTypes.func.isRequired,
};

const mapStateToProps = (state) => ({
  containers: state.stackstation.containers,
  selectedContainer: state.stackstation.selectedContainer,
  isShowingSideSheet: state.stackstation.isShowingSideSheet
});

const mapDispatchToProps = {
  toggleSideSheet,
  applyParameters,
  updateContainerIP
};

export default connect(mapStateToProps, mapDispatchToProps)(StackstationConfigForm);
