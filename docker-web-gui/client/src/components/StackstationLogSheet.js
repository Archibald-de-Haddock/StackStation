import React from 'react';
import { Pane, Table, Heading, Paragraph } from 'evergreen-ui';
import { connect } from 'react-redux';
import { startLogPolling, stopLogPolling } from '../store/actions/stackstation.action';
import { OPENBTS_2G, OPENBTS_3G, SRSRAN_4G, SRSRAN_5G } from '../constants';

class StackstationLogSheet extends React.PureComponent {
  componentDidMount() {
    const { selectedContainer, startLogPolling } = this.props;
    if (selectedContainer) {
      startLogPolling(selectedContainer);
    }
  }

  componentDidUpdate(prevProps) {
    const { selectedContainer, startLogPolling, stopLogPolling, containers } = this.props;

    // if container changed
    if (selectedContainer !== prevProps.selectedContainer) {
      stopLogPolling(prevProps.selectedContainer);
      if (
        selectedContainer &&
        containers[selectedContainer] &&
        containers[selectedContainer].serviceRunning
      ) {
        startLogPolling(selectedContainer);
      }
    }

    // Start polling if serviceRunning flips false->true on selected container
    else if (
      selectedContainer &&
      containers[selectedContainer] &&
      prevProps.containers[selectedContainer] && // exists previously
      prevProps.containers[selectedContainer].serviceRunning === false &&
      containers[selectedContainer].serviceRunning === true
    ) {
      setTimeout(() => {
        startLogPolling(selectedContainer);
      }, 10000);
    }
    // Stop polling if serviceRunning flips true->false on selected container

    else if (
      selectedContainer &&
      containers[selectedContainer] &&
      prevProps.containers[selectedContainer] && // exists previously
      prevProps.containers[selectedContainer].serviceRunning === true &&
      containers[selectedContainer].serviceRunning === false
    ) {
      stopLogPolling(selectedContainer);
    }
  }

  componentWillUnmount() {
    const { selectedContainer, stopLogPolling } = this.props;
    if (selectedContainer) {
      stopLogPolling(selectedContainer);
    }
  }

  render() {
    const { selectedContainer, containers } = this.props;

    const containerState = containers[selectedContainer];
    const liveLog = containerState?.liveLog;

    // Determine if there are actually no logs to display
    // i.e: empty string or empty dict or dict with empty arrays
    const noLogs =
      liveLog == null ||
      (typeof liveLog === 'string' && liveLog.trim() === '') ||
      (typeof liveLog === 'object' && Object.keys(liveLog).length === 0) ||
      (typeof liveLog === 'object' &&
        Object.values(liveLog).every(
          (v) => (Array.isArray(v) && v.length === 0) || v == null
        ));

    const isOpenBTS =
      selectedContainer === OPENBTS_2G;

    return (
      <Pane
        width="100%"
        height="100%"
        background="tint1"
        display="flex"
        flexDirection="column"
        padding={16}
        overflow="hidden"
        border="default"
      >
        <Pane flexShrink={0} marginBottom={8}>
          <Heading size={600}>Container Logs</Heading>
          <Paragraph size={400}>
            Container Name: {selectedContainer || 'None selected'}
          </Paragraph>
        </Pane>

        <Pane
          flex="1"
          overflowY="auto"
          background="white"
          padding={8}
          borderRadius={4}
          fontFamily="monospace"
        >
          {isOpenBTS && !noLogs ? (
            <Pane flex="1" overflowY="auto">
              <Table>
                <Table.Head>
                  <Table.TextHeaderCell>#</Table.TextHeaderCell>
                  {Object.keys(liveLog).map((field) => (
                    <Table.TextHeaderCell key={field}>{field}</Table.TextHeaderCell>
                  ))}
                </Table.Head>
                <Table.Body>
                  {(() => {
                    const numRows = Math.max(
                      ...Object.values(liveLog).map((arr) =>
                        Array.isArray(arr) ? arr.length : 0
                      )
                    );

                    return Array.from({ length: numRows }).map((_, index) => (
                      <Table.Row key={index}>
                        <Table.TextCell>{index}</Table.TextCell>
                        {Object.keys(liveLog).map((field) => (
                          <Table.TextCell key={field}>
                            {liveLog[field]?.[index] ?? ''}
                          </Table.TextCell>
                        ))}
                      </Table.Row>
                    ));
                  })()}
                </Table.Body>
              </Table>
            </Pane>
          ) : (
            <Pane flex="1" overflowY="auto">
              {noLogs ? (
                <Paragraph>No logs available.</Paragraph>
              ) : (
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                  {typeof liveLog === 'string'
                    ? liveLog
                    : JSON.stringify(liveLog, null, 2)}
                </pre>
              )}
            </Pane>
          )}
        </Pane>
      </Pane>
    );
  }
}

const mapStateToProps = (state) => ({
  selectedContainer: state.stackstation.selectedContainer,
  containers: state.stackstation.containers,
});

const mapDispatchToProps = {
  startLogPolling,
  stopLogPolling,
};

export default connect(mapStateToProps, mapDispatchToProps)(StackstationLogSheet);
