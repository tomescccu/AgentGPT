import React, { useState, useRef } from 'react';
import {
  Upload,
  Button,
  Input,
  Card,
  Progress,
  Typography,
  Space,
  Divider,
  Alert,
  List,
  Tag,
  Modal,
  message,
  Row,
  Col
} from 'antd';
import {
  UploadOutlined,
  PlayCircleOutlined,
  DownloadOutlined,
  SoundOutlined,
  FileTextOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const AudiobookGeneratorPreview = () => {
  const [apiKey, setApiKey] = useState('');
  const [file, setFile] = useState(null);
  const [originalText, setOriginalText] = useState('');
  const [cleanedText, setCleanedText] = useState('');
  const [voiceInstructions, setVoiceInstructions] = useState('');
  const [previewAudio, setPreviewAudio] = useState(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [isGeneratingFull, setIsGeneratingFull] = useState(false);
  const [progress, setProgress] = useState(0);
  const [audioChunks, setAudioChunks] = useState([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const audioRef = useRef(null);

  // Text cleaning function
  const cleanText = (text) => {
    let cleaned = text;
    
    // Remove page numbers (various formats)
    cleaned = cleaned.replace(/^\s*\d+\s*$/gm, ''); // Standalone numbers
    cleaned = cleaned.replace(/^Page \d+.*$/gm, ''); // "Page X" format
    cleaned = cleaned.replace(/^\s*-\s*\d+\s*-\s*$/gm, ''); // "- X -" format
    
    // Remove repeated headers/footers (lines that appear multiple times)
    const lines = cleaned.split('\n');
    const lineCount = {};
    lines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed.length > 5) { // Only count substantial lines
        lineCount[trimmed] = (lineCount[trimmed] || 0) + 1;
      }
    });
    
    // Remove lines that appear more than 3 times (likely headers/footers)
    const repeatedLines = Object.keys(lineCount).filter(line => lineCount[line] > 3);
    repeatedLines.forEach(line => {
      cleaned = cleaned.replace(new RegExp('^' + line.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'gm'), '');
    });
    
    // Clean up extra whitespace
    cleaned = cleaned.replace(/\n\s*\n\s*\n/g, '\n\n'); // Multiple newlines to double
    cleaned = cleaned.replace(/^\s+|\s+$/g, ''); // Trim start/end
    
    return cleaned;
  };

  // Handle file upload
  const handleFileUpload = (info) => {
    const file = info.file.originFileObj || info.file;
    if (file && file.type === 'text/plain') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target.result;
        setOriginalText(text);
        const cleaned = cleanText(text);
        setCleanedText(cleaned);
        setFile(file);
        message.success('File uploaded and cleaned successfully!');
      };
      reader.readAsText(file);
    } else {
      message.error('Please upload a .txt file');
    }
    return false; // Prevent default upload
  };

  // Generate audio using OpenAI TTS
  const generateAudio = async (text, isPreview = false) => {
    if (!apiKey) {
      message.error('Please enter your OpenAI API key');
      return null;
    }

    const instructions = voiceInstructions ? `Please read this text with a ${voiceInstructions} tone: ` : '';
    const fullText = instructions + text;

    try {
      const response = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'tts-1-hd-1106',
          input: fullText,
          voice: 'shimmer',
          response_format: 'mp3',
        }),
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      return {
        blob: audioBlob,
        url: audioUrl,
        text: text.substring(0, 100) + (text.length > 100 ? '...' : '')
      };
    } catch (error) {
      console.error('Error generating audio:', error);
      message.error(`Failed to generate audio: ${error.message}`);
      return null;
    }
  };

  // Generate preview
  const handleGeneratePreview = async () => {
    if (!cleanedText) {
      message.error('Please upload a text file first');
      return;
    }

    setIsGeneratingPreview(true);
    const previewText = cleanedText.substring(0, 800);
    const audio = await generateAudio(previewText, true);
    
    if (audio) {
      setPreviewAudio(audio);
      message.success('Preview generated successfully!');
    }
    
    setIsGeneratingPreview(false);
  };

  // Play preview audio
  const playPreview = () => {
    if (previewAudio && audioRef.current) {
      audioRef.current.src = previewAudio.url;
      audioRef.current.play();
    }
  };

  // Split text into chunks
  const splitTextIntoChunks = (text, chunkSize = 3900) => {
    const chunks = [];
    let currentChunk = '';
    const sentences = text.split(/[.!?]+/);
    
    for (const sentence of sentences) {
      if (currentChunk.length + sentence.length > chunkSize && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = sentence;
      } else {
        currentChunk += sentence + '.';
      }
    }
    
    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }
    
    return chunks;
  };

  // Generate full audiobook
  const handleGenerateFullAudiobook = async () => {
    setIsGeneratingFull(true);
    setProgress(0);
    setAudioChunks([]);
    setShowConfirmModal(false);

    const chunks = splitTextIntoChunks(cleanedText);
    const generatedChunks = [];

    for (let i = 0; i < chunks.length; i++) {
      const audio = await generateAudio(chunks[i]);
      if (audio) {
        generatedChunks.push({
          ...audio,
          index: i + 1,
          filename: `audiobook_part_${String(i + 1).padStart(3, '0')}.mp3`
        });
      }
      
      setProgress(Math.round(((i + 1) / chunks.length) * 100));
      setAudioChunks([...generatedChunks]);
    }

    setIsGeneratingFull(false);
    message.success(`Audiobook generated successfully! ${generatedChunks.length} parts created.`);
  };

  // Download audio file
  const downloadAudio = (audio) => {
    const link = document.createElement('a');
    link.href = audio.url;
    link.download = audio.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <Title level={1} style={{ textAlign: 'center', marginBottom: '32px' }}>
        <SoundOutlined /> Audiobook Generator
      </Title>

      {/* API Key Input */}
      <Card title="OpenAI API Configuration" style={{ marginBottom: '24px' }}>
        <Input.Password
          placeholder="Enter your OpenAI API key"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          style={{ width: '100%' }}
        />
        <Text type="secondary" style={{ display: 'block', marginTop: '8px' }}>
          Your API key is stored locally and never sent anywhere except OpenAI's servers.
        </Text>
      </Card>

      {/* File Upload */}
      <Card title="Upload Text File" style={{ marginBottom: '24px' }}>
        <Upload
          beforeUpload={handleFileUpload}
          accept=".txt"
          maxCount={1}
          showUploadList={false}
        >
          <Button icon={<UploadOutlined />} size="large">
            Select .txt File
          </Button>
        </Upload>
        {file && (
          <Alert
            message={`File loaded: ${file.name}`}
            description={`Original: ${originalText.length} characters → Cleaned: ${cleanedText.length} characters`}
            type="success"
            style={{ marginTop: '16px' }}
            showIcon
          />
        )}
      </Card>

      {/* Voice Instructions */}
      {cleanedText && (
        <Card title="Voice Instructions" style={{ marginBottom: '24px' }}>
          <TextArea
            placeholder="Describe how the voice should read (e.g., mysterious, energetic, sad, dramatic, calm)"
            value={voiceInstructions}
            onChange={(e) => setVoiceInstructions(e.target.value)}
            rows={2}
          />
          <Text type="secondary" style={{ display: 'block', marginTop: '8px' }}>
            Using voice: <Tag color="blue">Shimmer</Tag>
          </Text>
        </Card>
      )}

      {/* Text Preview */}
      {cleanedText && (
        <Card title="Cleaned Text Preview" style={{ marginBottom: '24px' }}>
          <Paragraph
            ellipsis={{ rows: 6, expandable: true, symbol: 'Show more' }}
            style={{ whiteSpace: 'pre-wrap', backgroundColor: '#f5f5f5', padding: '16px', borderRadius: '6px' }}
          >
            {cleanedText}
          </Paragraph>
          <Text type="secondary">
            Total characters: {cleanedText.length} | Estimated chunks: {Math.ceil(cleanedText.length / 3900)}
          </Text>
        </Card>
      )}

      {/* Generate Preview */}
      {cleanedText && (
        <Card title="Audio Preview" style={{ marginBottom: '24px' }}>
          <Space direction="vertical" style={{ width: '100%' }}>
            <Button
              type="primary"
              icon={<SoundOutlined />}
              loading={isGeneratingPreview}
              onClick={handleGeneratePreview}
              size="large"
            >
              Generate Preview (First 800 characters)
            </Button>
            
            {previewAudio && (
              <Space>
                <Button
                  icon={<PlayCircleOutlined />}
                  onClick={playPreview}
                >
                  Play Preview
                </Button>
                <Text type="secondary">Preview ready!</Text>
              </Space>
            )}
            
            <audio ref={audioRef} controls style={{ width: '100%', marginTop: '16px' }} />
          </Space>
        </Card>
      )}

      {/* Confirmation Modal */}
      <Modal
        title="Generate Full Audiobook"
        open={showConfirmModal}
        onOk={handleGenerateFullAudiobook}
        onCancel={() => setShowConfirmModal(false)}
        okText="Yes, Generate Full Audiobook"
        cancelText="Cancel"
        okButtonProps={{ loading: isGeneratingFull }}
      >
        <p>Do you want to generate the full audiobook?</p>
        <p>This will create approximately {Math.ceil(cleanedText.length / 3900)} audio files.</p>
        <p><strong>Note:</strong> This may take several minutes and will use your OpenAI API credits.</p>
      </Modal>

      {/* Generate Full Audiobook Button */}
      {previewAudio && !isGeneratingFull && (
        <Card title="Full Audiobook Generation" style={{ marginBottom: '24px' }}>
          <Button
            type="primary"
            size="large"
            icon={<FileTextOutlined />}
            onClick={() => setShowConfirmModal(true)}
            style={{ marginBottom: '16px' }}
          >
            Generate Full Audiobook
          </Button>
        </Card>
      )}

      {/* Progress */}
      {isGeneratingFull && (
        <Card title="Generation Progress" style={{ marginBottom: '24px' }}>
          <Progress percent={progress} status="active" />
          <Text type="secondary">Generating audiobook parts...</Text>
        </Card>
      )}

      {/* Audio Files List */}
      {audioChunks.length > 0 && (
        <Card title="Generated Audio Files">
          <List
            dataSource={audioChunks}
            renderItem={(audio) => (
              <List.Item
                actions={[
                  <Button
                    icon={<PlayCircleOutlined />}
                    onClick={() => {
                      const audioElement = new Audio(audio.url);
                      audioElement.play();
                    }}
                  >
                    Play
                  </Button>,
                  <Button
                    icon={<DownloadOutlined />}
                    onClick={() => downloadAudio(audio)}
                    type="primary"
                  >
                    Download
                  </Button>
                ]}
              >
                <List.Item.Meta
                  avatar={<CheckCircleOutlined style={{ color: '#52c41a', fontSize: '18px' }} />}
                  title={`Part ${audio.index}: ${audio.filename}`}
                  description={audio.text}
                />
              </List.Item>
            )}
          />
          
          {audioChunks.length > 0 && !isGeneratingFull && (
            <Alert
              message="Audiobook Generation Complete!"
              description={`Successfully generated ${audioChunks.length} audio files. Click download to save each part.`}
              type="success"
              showIcon
              style={{ marginTop: '16px' }}
            />
          )}
        </Card>
      )}
    </div>
  );
};

export default AudiobookGeneratorPreview;