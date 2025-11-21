import React, { useState } from 'react';
import {
  Page,
  Header,
  Content,
  HeaderLabel,
} from '@backstage/core-components';
import {
  Box,
  TextField,
  Button,
  Paper,
  Typography,
  makeStyles,
  CircularProgress,
  Avatar,
} from '@material-ui/core';
import SendIcon from '@material-ui/icons/Send';
import SmartToyIcon from '@material-ui/icons/SmartToy';
import PersonIcon from '@material-ui/icons/Person';

const useStyles = makeStyles(theme => ({
  chatContainer: {
    maxWidth: 900,
    margin: '0 auto',
    height: 'calc(100vh - 300px)',
    display: 'flex',
    flexDirection: 'column',
  },
  messagesContainer: {
    flex: 1,
    overflowY: 'auto',
    padding: theme.spacing(2),
    backgroundColor: theme.palette.background.default,
    borderRadius: theme.spacing(1),
    marginBottom: theme.spacing(2),
  },
  messageRow: {
    display: 'flex',
    marginBottom: theme.spacing(2),
    gap: theme.spacing(1.5),
  },
  userMessage: {
    justifyContent: 'flex-end',
  },
  assistantMessage: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '70%',
    padding: theme.spacing(1.5, 2),
    borderRadius: theme.spacing(2),
    wordWrap: 'break-word',
  },
  userBubble: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
  },
  assistantBubble: {
    backgroundColor: theme.palette.background.paper,
    border: `1px solid ${theme.palette.divider}`,
  },
  inputContainer: {
    display: 'flex',
    gap: theme.spacing(1),
    alignItems: 'flex-end',
  },
  inputField: {
    flex: 1,
  },
  avatar: {
    width: theme.spacing(4),
    height: theme.spacing(4),
  },
  userAvatar: {
    backgroundColor: theme.palette.primary.main,
  },
  assistantAvatar: {
    backgroundColor: theme.palette.secondary.main,
  },
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
  },
}));

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export const SupportAssistantPage = () => {
  const classes = useStyles();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Hello! I\'m your support assistant. How can I help you today?',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      // Call the backend API (adjust URL based on your backend setup)
      const response = await fetch('/api/support-assistant/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: inputValue,
          history: messages,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from assistant');
      }

      const data = await response.json();

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage: Message = {
        role: 'assistant',
        content: `Sorry, I encountered an error: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again or contact support if the issue persists.`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <Page themeId="tool">
      <Header title="Support Assistant" subtitle="Ask questions and get instant help">
        <HeaderLabel label="AI-Powered" value="Demo" />
      </Header>
      <Content>
        <Box className={classes.chatContainer}>
          <Paper className={classes.messagesContainer} elevation={0}>
            {messages.map((message, index) => (
              <Box
                key={index}
                className={`${classes.messageRow} ${
                  message.role === 'user'
                    ? classes.userMessage
                    : classes.assistantMessage
                }`}
              >
                {message.role === 'assistant' && (
                  <Avatar className={`${classes.avatar} ${classes.assistantAvatar}`}>
                    <SmartToyIcon fontSize="small" />
                  </Avatar>
                )}
                <Paper
                  className={`${classes.messageBubble} ${
                    message.role === 'user'
                      ? classes.userBubble
                      : classes.assistantBubble
                  }`}
                  elevation={1}
                >
                  <Typography variant="body1">{message.content}</Typography>
                </Paper>
                {message.role === 'user' && (
                  <Avatar className={`${classes.avatar} ${classes.userAvatar}`}>
                    <PersonIcon fontSize="small" />
                  </Avatar>
                )}
              </Box>
            ))}
            {isLoading && (
              <Box className={`${classes.messageRow} ${classes.assistantMessage}`}>
                <Avatar className={`${classes.avatar} ${classes.assistantAvatar}`}>
                  <SmartToyIcon fontSize="small" />
                </Avatar>
                <Paper className={`${classes.messageBubble} ${classes.assistantBubble}`} elevation={1}>
                  <Box className={classes.loadingContainer}>
                    <CircularProgress size={16} />
                    <Typography variant="body2">Thinking...</Typography>
                  </Box>
                </Paper>
              </Box>
            )}
          </Paper>

          <Box className={classes.inputContainer}>
            <TextField
              className={classes.inputField}
              variant="outlined"
              placeholder="Type your question here..."
              multiline
              maxRows={4}
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
            />
            <Button
              variant="contained"
              color="primary"
              endIcon={<SendIcon />}
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading}
            >
              Send
            </Button>
          </Box>
        </Box>
      </Content>
    </Page>
  );
};

