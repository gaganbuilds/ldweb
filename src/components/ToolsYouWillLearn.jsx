import { Database, Sparkles, Wrench } from 'lucide-react';
import {
  PowerBIIcon,
  OpenAIIcon,
  LangChainIcon,
  HuggingFaceIcon
} from './CourseIcons';
import styles from './CourseDetailsSection.module.css';

function renderCustomIcon(key) {
  switch (key) {
    case 'powerbi':
      return <PowerBIIcon />;
    case 'openai':
      return <OpenAIIcon />;
    case 'langchain':
      return <LangChainIcon />;
    case 'huggingface':
      return <HuggingFaceIcon />;
    case 'pgadmin':
      return <Database size={26} strokeWidth={1.8} color="#336791" />;
    case 'vectordb':
      return <Sparkles size={26} strokeWidth={1.8} color="#006747" />;
    default:
      return <Wrench size={24} strokeWidth={1.8} color="#006747" />;
  }
}

export default function ToolsYouWillLearn({ tools = [] }) {
  if (!tools.length) return null;

  return (
    <div className={styles.sidebarCard}>
      <div className={styles.toolsHeader}>
        <h3 className={styles.toolsTitle}>Tools You&apos;ll Learn</h3>
        <p className={styles.toolsSubtitle}>
          Get hands-on experience with the industry tools used by professionals.
        </p>
      </div>

      <div className={styles.toolsGrid}>
        {tools.map((tool) => (
          <div key={tool.name} className={styles.toolItem}>
            <div className={styles.toolLogoBox} aria-hidden="true">
              {tool.deviconClass ? (
                <i className={`${tool.deviconClass} ${styles.toolDevicon}`} />
              ) : (
                <div className={styles.toolCustomSvg}>
                  {renderCustomIcon(tool.customIconKey)}
                </div>
              )}
            </div>
            <span className={styles.toolName}>{tool.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
