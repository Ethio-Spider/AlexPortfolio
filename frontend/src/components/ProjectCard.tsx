import { ArrowUpRight, LockKeyhole } from 'lucide-react';
import { getAssetUrl } from '../services/api';
import type { Project } from '../types';

export function ProjectCard({ project, index }: { project: Project; index: number }) {
  return (
    <article className={`project-card ${index === 0 ? 'project-featured' : ''}`}>
      <div className="project-card-top">
        <span className="project-index">0{index + 1}</span>
        {project.repositoryPrivate && <span className="private-badge"><LockKeyhole size={13} /> Private repository</span>}
      </div>
      {project.imagePath && <img className="project-image" src={getAssetUrl(project.imagePath)} alt="" loading="lazy" />}
      <div className="project-card-content">
        <p className="project-kicker">{project.techStack.slice(0, 2).join(' / ')}</p>
        <h3>{project.title}</h3>
        <p className="project-summary">{project.summary}</p>
        <p className="project-description">{project.description}</p>
        <div className="tag-list">
          {project.techStack.map((technology) => <span className="tag" key={technology}>{technology}</span>)}
        </div>
        <div className="project-links">
          {project.projectUrl && <a href={project.projectUrl} target="_blank" rel="noreferrer">Live project <ArrowUpRight size={16} /></a>}
          {project.repositoryUrl && <a href={project.repositoryUrl} target="_blank" rel="noreferrer">Source code <ArrowUpRight size={16} /></a>}
          {project.repositoryPrivate && <span className="private-note">Source available to authorized users</span>}
        </div>
      </div>
    </article>
  );
}
