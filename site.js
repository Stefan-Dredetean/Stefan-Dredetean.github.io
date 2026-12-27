(() => {
  const page = document.body.dataset.page;
  const draftMode=window.PORTFOLIO_DRAFT_ENABLED===true;
  const esc = (s='')=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone = obj=>JSON.parse(JSON.stringify(obj));
  const nonempty = (s)=>typeof s==='string' && s.trim().length>0;
  const safeImage = s => nonempty(s) && /^(data:image\/(png|jpeg|gif|webp|avif);base64,|https?:\/\/)/i.test(s) ? s : '';
  const safePdf = s=>nonempty(s) && /^(data:application\/pdf;base64,|https?:\/\/)/i.test(s)?s:'';
  const safeHttp = s=>nonempty(s)&&/^https?:\/\//i.test(s)?s:'';
  const safePhone = s=>{if(!nonempty(s)||!/^\+?[\d\s().-]+$/.test(s.trim()))return '';const digits=s.replace(/\D/g,'');return digits.length>=7&&digits.length<=15?'tel:'+(s.trim().startsWith('+')?'+':'')+digits:'';};
  const text=(s,fallback='Add content here.')=>nonempty(s)?'<p class="prose">'+esc(s)+'</p>':'<p class="empty-text">'+esc(fallback)+'</p>';
  // Render the editable calculation field as a small, safe Markdown-like report.
  const calcInline=s=>String(s).split(/(\*\*[^*\n]+\*\*)/g).map(part=>part.startsWith('**')&&part.endsWith('**')?'<strong>'+esc(part.slice(2,-2))+'</strong>':esc(part)).join('');
  const calcMath=s=>esc(s).replace(/([a-zA-Z])_([a-zA-Z]+|[0-9]+)/g,'$1<sub>$2</sub>').replace(/\bK([pid])\b/g,'K<sub>$1</sub>');
  function calculations(s,fallback){
    if(!nonempty(s))return text('',fallback);
    const lines=s.replace(/\r\n?/g,'\n').split('\n');
    const sections=[];let current={heading:'',blocks:[]}, paragraph=[], bullets=[];
    const flushParagraph=()=>{if(paragraph.length){current.blocks.push('<p class="calc-prose">'+paragraph.map(calcInline).join('<br>')+'</p>');paragraph=[];}};
    const flushBullets=()=>{
      if(!bullets.length)return;
      const pairs=bullets.map(b=>b.match(/^([^:]{1,70}):\s*([+−-]?(?:\d|\.\d).{0,95})$/));
      if(bullets.length>=2&&pairs.every(Boolean)){
        current.blocks.push('<dl class="calc-metrics">'+pairs.map(m=>'<div class="calc-metric"><dt>'+calcInline(m[1])+'</dt><dd>'+calcInline(m[2])+'</dd></div>').join('')+'</dl>');
      }else current.blocks.push('<ul class="calc-list">'+bullets.map(b=>'<li>'+calcInline(b)+'</li>').join('')+'</ul>');
      bullets=[];
    };
    const flush=()=>{flushParagraph();flushBullets();};
    const commit=()=>{flush();if(current.heading||current.blocks.length)sections.push(current);};
    for(const raw of lines){
      const line=raw.trim();
      if(!line){flush();continue;}
      const heading=line.match(/^#{1,6}\s+(.+)$/);
      if(heading){commit();current={heading:heading[1],blocks:[]};continue;}
      const bullet=line.match(/^(?:[-*•]\s+)(.+)$/);
      if(bullet){flushParagraph();bullets.push(bullet[1]);continue;}
      flushBullets();
      const formula=line.match(/^\*\*([^*]+?):?\*\*\s*:?\s*(.+)$/);
      if(formula&&/=/.test(formula[2])){
        flushParagraph();current.blocks.push('<div class="calc-equation"><span class="calc-equation-label">'+esc(formula[1].replace(/:$/,''))+'</span><div class="calc-formula">'+calcMath(formula[2])+'</div></div>');continue;
      }
      paragraph.push(line);
    }
    commit();
    return '<div class="calculation-report">'+sections.map(sec=>'<div class="calc-group">'+(sec.heading?'<h3>'+calcInline(sec.heading)+'</h3>':'')+sec.blocks.join('')+'</div>').join('')+'</div>';
  }
  const svg=(type='image')=>{
    const paths={
      image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
      person:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
      doc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
      mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
      phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 11.2 19a19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-2.9-8.6A2 2 0 0 1 4.3 2h3a2 2 0 0 1 2 1.7L10 7a2 2 0 0 1-.6 2l-1.3 1.3a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2-.6l3.3.7a2 2 0 0 1 1.3 1.8z"/>',
      link:'<path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2"/><path d="M14 11a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2"/>'
    };
    return '<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(paths[type]||paths.image)+'</svg>';
  };
  const placeholder=(label,classes='',type='image')=>'<div class="placeholder '+classes+'">'+svg(type)+'<span>'+esc(label)+'</span></div>';
  const img=(src,alt,classes,label)=>safeImage(src)?'<img class="'+classes+'" src="'+esc(src)+'" alt="'+esc(alt)+'" loading="lazy">':placeholder(label,classes);
  const title=(h,desc,above='')=>'<div class="page-top"><div class="shell">'+(above?'<p class="eyebrow">'+esc(above)+'</p>':'')+'<h1>'+esc(h)+'</h1>'+(desc?'<p>'+esc(desc)+'</p>':'')+'</div></div>';
  const header=(d)=>{
    const brand=nonempty(d.profile.name)?d.profile.name:'Your Name';
    const links=[['index','Home','home'],['about','About','about'],['experience','Experience','experience'],['projects','Projects','projects'],['resume','Résumé','resume'],['contact','Contact','contact']];
    const homepage=page==='index';
    document.getElementById('site-header').innerHTML='<div class="shell header-inner"><a class="brand" href="index.html#home"><span class="brand-name">'+esc(brand)+'</span></a><nav class="nav" id="nav" aria-label="Main navigation">'+links.map(([id,label,anchor])=>{
      const active=page===id||(page==='project'&&id==='projects');
      const href=homepage?'#'+anchor:(id==='index'?'index.html#home':'index.html#'+anchor);
      return '<a href="'+href+'" data-anchor="'+anchor+'" '+(active?'class="active" aria-current="location"':'')+'>'+label+'</a>';
    }).join('')+'</nav><div class="header-tools">'+(draftMode?'<a class="edit-link" href="editor.html" '+(page==='editor'?'aria-current="page"':'')+'>Edit draft</a>':'')+'<button class="menu-button" aria-expanded="false" aria-controls="nav">Menu</button></div></div>';
    const menu=document.querySelector('.menu-button'),nav=document.querySelector('.nav');
    menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!open));nav.classList.toggle('open',!open);});
    nav.addEventListener('click',e=>{if(e.target.tagName==='A'){menu.setAttribute('aria-expanded','false');nav.classList.remove('open');}});
    const footer=document.getElementById('site-footer');footer.className='site-footer';footer.innerHTML='<div class="shell footer-inner"><p>© '+new Date().getFullYear()+' '+esc(brand)+'</p><div class="footer-nav"><a href="index.html#home">Back to top</a><a href="projects.html">All projects</a><a href="contact.html">Contact</a></div></div>';
  };
  const projectUrl=p=>'project.html?id='+encodeURIComponent(p.id);
  const card=p=>'<a class="project-card" href="'+projectUrl(p)+'">'+img(p.cover,p.title,'cover','Project image')+'<div class="project-card-body"><div class="project-meta"><span>'+esc(p.category||p.organization||'Project category')+'</span>'+(p.duration?'<span class="project-date">'+esc(p.duration)+'</span>':'')+'</div><h3>'+esc(p.title||'Untitled project')+'</h3><p class="project-card-summary">'+esc((p.summary||'Project summary').replace(/\s+/g,' ').trim())+'</p><span class="card-link">View project</span></div></a>';
  const featured=d=>d.projects.filter(p=>p.featured).slice(0,3);
  const sectionHeading=(h,description='')=>'<div class="home-section-heading"><h2>'+esc(h)+'</h2>'+(description?'<p>'+esc(description)+'</p>':'')+'</div>';
  const home=d=>{
    const p=d.profile, f=featured(d), c=d.contact;
    const edu=p.education.length?p.education.map(education).join(''):'<div class="home-empty"><h4>Institution / Degree</h4><p>Academic background and education details.</p></div>';
    const skills=p.skills.length?'<div class="pill-list">'+p.skills.map(s=>'<span class="tag">'+esc(s)+'</span>').join('')+'</div>':'<p class="empty-text">Technical skills and engineering tools.</p>';
    const professionalEntries=d.experiences.filter(e=>e.type!=='Publications');
    const experience=professionalEntries.length?professionalEntries.slice(0,3).map(expCard).join(''):['Professional experience','Engineering team experience','Research experience'].map(x=>'<article class="home-experience-item"><h3>'+esc(x)+'</h3><p class="empty-text">Position, organization, responsibilities and accomplishments.</p></article>').join('');
    const experienceTeaser=professionalEntries.length>3?'<div class="experience-teaser" aria-hidden="true"><div class="home-experience">'+expCard(professionalEntries[3])+'</div></div>':'';
    const file=safePdf(d.resume.file), fileName=d.resume.name||'resume.pdf';
    const links=[['Email',c.email,c.email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)?'mailto:'+c.email:''],['LinkedIn',c.linkedin,safeHttp(c.linkedin)],...(nonempty(c.phone)?[['Phone',c.phone,safePhone(c.phone)]]:[])];
    return '<section class="hero" id="home"><div class="shell hero-inner"><div class="hero-copy"><h1>Hi, I’m <span>'+esc(p.name||'Your Name')+'</span>.</h1><p class="hero-headline">'+esc(p.headline||'Engineering portfolio')+'</p><p class="description">'+esc(p.summary||'Professional summary and introduction.')+'</p><div class="actions"><a class="btn" href="#projects">View my work</a><a class="btn secondary" href="#resume">Résumé</a></div></div></div></section>'+
    '<section class="home-section" id="about"><div class="shell">'+sectionHeading('About me')+'<div class="home-about-grid"><div><div class="about-intro">'+(safeImage(p.portrait)?'<img class="about-portrait" src="'+esc(p.portrait)+'" alt="Profile photograph">':'')+'<div><h3>Background</h3>'+text(p.background,'Personal and professional background.')+'</div></div><div class="home-about-sub"><h3>Career interests</h3>'+text(p.career,'Engineering areas and career interests.')+'</div><div class="home-about-sub"><h3>Personal interests</h3>'+text(p.interests,'Interests outside of engineering.')+'</div></div><div><h3 class="home-subheading">Education</h3>'+edu+'<h3 class="home-subheading skills-heading">Technical skills</h3>'+skills+'</div></div><div class="section-more"><a class="text-link" href="about.html">More about me</a></div></div></section>'+
    '<section class="home-section home-tinted" id="experience"><div class="shell">'+sectionHeading('Experience')+'<div class="home-experience">'+experience+'</div>'+experienceTeaser+'<div class="section-more"><a class="btn" href="experience.html">View all experience &amp; publications</a></div></div></section>'+
    '<section class="home-section" id="projects"><div class="shell">'+sectionHeading('Projects','Selected engineering work')+'<div class="project-grid">'+(f.length?f.map(card).join(''):'<p class="empty-text">No featured projects selected.</p>')+'</div><div class="section-more"><a class="btn secondary" href="projects.html">View all projects</a></div></div></section>'+
    '<section class="home-section home-tinted" id="resume"><div class="shell resume-home">'+sectionHeading('Résumé')+'<p class="prose">'+(file?'View the latest résumé.':'Résumé placeholder. Add your PDF in the draft editor.')+'</p><div class="actions"><a class="btn" href="resume.html">View résumé</a>'+(file?'<a class="btn secondary" href="'+esc(file)+'" download="'+esc(fileName)+'">Download PDF</a>':'')+'</div></div></section>'+
    '<section class="home-section" id="contact"><div class="shell">'+sectionHeading('Contact')+'<div class="home-contact"><div>'+text(c.message,'Professional contact introduction.')+'</div><div class="home-contact-links">'+links.map(([label,value,url])=>'<div><strong>'+label+'</strong>'+(url?'<a href="'+esc(url)+'" '+(url.startsWith('http')?'target="_blank" rel="noopener noreferrer"':'')+'>'+esc(value)+'</a>':'<span>'+esc(value||label+' placeholder')+'</span>')+'</div>').join('')+(p.location?'<div><strong>Location</strong><span>'+esc(p.location)+'</span></div>':'')+'</div></div></div></section>';
  };
  const education=e=>'<article class="record"><div><h3>'+esc(e.school||'Institution')+'</h3><p class="company">'+esc(e.degree||'Degree / program')+'</p></div><p class="date">'+esc(e.duration||'Dates')+'</p><div class="detail">'+text(e.details,'Academic details and achievements.')+'</div></article>';
  const about=d=>{
    const p=d.profile;
    return title('About','Background, education, interests and technical focus.')+'<div class="shell section content-grid"><div><section class="content-block"><h2>Background</h2>'+text(p.background,'Personal and professional background.')+'</section><section class="content-block"><h2>Education</h2><div class="record-list">'+(p.education.length?p.education.map(education).join(''):'<div class="empty-record"><h3>Institution / Degree</h3><p class="empty-text">Education details, dates and academic highlights.</p></div>')+'</div></section><section class="content-block"><h2>Career interests</h2>'+text(p.career,'Career directions and engineering areas of interest.')+'</section><section class="content-block"><h2>Personal interests</h2>'+text(p.interests,'Interests outside of engineering.')+'</section></div><aside>'+(safeImage(p.portrait)?img(p.portrait,'Profile photograph','project-detail-cover','Profile photograph'):'')+'<div class="aside-card"><h3>Technical skills</h3>'+(p.skills.length?'<div class="pill-list">'+p.skills.map(s=>'<span class="tag">'+esc(s)+'</span>').join('')+'</div>':'<p>Engineering tools, software and technical skills.</p>')+'</div>'+(p.location?'<div class="aside-card"><h3>Location</h3><p>'+esc(p.location)+'</p></div>':'')+'</aside></div>';
  };
  const expCard=e=>'<article class="record"><div><h3>'+esc(e.role||'Position / role')+'</h3><p class="company">'+esc(e.organization||'Organization')+'</p><p class="subtle">'+esc(e.location||'')+'</p></div><p class="date">'+esc(e.duration||'Dates')+'</p><div class="detail">'+text(e.details,'Responsibilities, contributions and accomplishments.')+'</div></article>';
  const publicationCard=e=>{
    const publicationTitle=e.publicationTitle||'Publication title';
    const url=safeHttp(e.publicationUrl);
    const publication=url?'<a class="publication-title" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(publicationTitle)+'</a>':'<cite class="publication-title">'+esc(publicationTitle)+'</cite>';
    const heading=[e.role||'Contribution / role',e.organization||'Conference, journal or publisher'].map(esc).join(' <span class="publication-separator">|</span> ');
    return '<article class="record publication-record"><div><h3>'+heading+'</h3>'+publication+'</div>'+(e.duration?'<p class="date">'+esc(e.duration)+'</p>':'')+(nonempty(e.details)?'<div class="detail">'+text(e.details)+'</div>':'')+'</article>';
  };
  const experience=d=>{
    const types=['Professional experience','Engineering team experience','Research experience','Publications','Other experience'];
    return title('Experience','Professional, engineering team and research experience.')+'<div class="shell section content-grid"><div>'+types.map((t,i)=>{const a=d.experiences.filter(e=>(e.type||types[0])===t);if((t==='Publications'||t==='Other experience')&&!a.length)return '';return '<section class="content-block"><h2>'+(t==='Publications'?'Publications &amp; research recognition':t)+'</h2><div class="record-list">'+(a.length?a.map(t==='Publications'?publicationCard:expCard).join(''):'<div class="empty-record"><h3>Position / role</h3><p class="empty-text">Organization, dates and accomplishments.</p></div>')+'</div></section>';}).join('')+'</div><aside><div class="aside-card"><h3>Related work</h3><p>Explore engineering projects and case studies.</p><p style="margin-top:14px"><a class="text-link" href="projects.html">View projects</a></p></div><div class="aside-card"><h3>Résumé</h3><p><a class="text-link" href="resume.html">View résumé</a></p></div></aside></div>';
  };
  const projects=d=>{
    const cats=[...new Set(d.projects.map(p=>p.category).filter(nonempty))];
    return title('Projects','Engineering projects, technical work and case studies.')+'<div class="shell section"><div class="filters" aria-label="Filter projects"><button data-category="" aria-pressed="true" type="button">All projects</button>'+cats.map(c=>'<button type="button" data-category="'+esc(c)+'" aria-pressed="false">'+esc(c)+'</button>').join('')+'<div class="search"><input id="project-search" type="search" placeholder="Search projects" aria-label="Search projects"></div></div><div class="project-grid" id="project-grid">'+d.projects.map(card).join('')+'</div></div>';
  };
  const project=d=>{
    const id=new URLSearchParams(location.search).get('id')||d.projects[0]?.id, index=d.projects.findIndex(p=>p.id===id),p=d.projects[index];
    if(!p)return title('Project not found','This project may have been removed from the draft.')+'<div class="shell section"><a class="btn" href="projects.html">All projects</a></div>';
    const sections=[['overview','Project overview','summary','Project background, objective and context.'],['requirements','Engineering requirements','requirements','Specifications, constraints and design targets.'],['methodology','Design & methodology','methodology','Design approach, alternatives and analysis.'],['gallery','Project images & diagrams','gallery',''],['calculations','Engineering calculations','calculations','Equations, assumptions, calculations and supporting analysis.'],['testing','Testing & validation','testing','Test methods, validation approach and evidence.'],['results','Results','results','Outcomes, performance metrics and conclusions.'],['contributions','Personal contributions','contributions','Responsibilities and individual engineering contributions.']];
    const extra=(p.extraSections||[]).map((s,i)=>({s,i})).filter(({s})=>nonempty(s.body));
    const galleryImage=(g,shared='')=>safeImage(g.src)?'<figure><button class="gallery-item" type="button" data-image="'+esc(g.src)+'" data-caption="'+esc(g.caption||shared||'Project image')+'"><img loading="lazy" src="'+esc(g.src)+'" alt="'+esc(g.caption||shared||'Project image')+'"></button>'+(g.caption?'<figcaption>'+esc(g.caption)+'</figcaption>':'')+'</figure>':'';
    const galleryEntry=g=>{
      if(!Array.isArray(g.images))return galleryImage(g);
      const images=g.images.filter(im=>safeImage(im.src));if(!images.length)return '';
      return '<div class="gallery-group"><div class="gallery-group-grid'+(images.length===1?' single':'')+'">'+images.map(im=>galleryImage(im,g.caption)).join('')+'</div>'+(g.caption?'<p class="gallery-group-caption">'+esc(g.caption)+'</p>':'')+'</div>';
    };
    const galleryEntries=(p.gallery||[]).map(galleryEntry).filter(Boolean);
    const gallery=galleryEntries.length?'<div class="gallery">'+galleryEntries.join('')+'</div>':'';
    const visibleSections=sections.filter(([key,,prop])=>key==='gallery'?galleryEntries.length>0:nonempty(p[prop]));
    const nav=visibleSections.map(([key,name])=>'<a href="#'+key+'">'+esc(name)+'</a>').join('')+extra.map(({s,i})=>'<a href="#extra-'+i+'">'+esc(s.title||'Additional section')+'</a>').join('');
    const body=visibleSections.map(([key,name,prop,fallback])=>'<section id="'+key+'"><h2>'+name+'</h2>'+(key==='gallery'?gallery:key==='calculations'?calculations(p.calculations,fallback):text(p[prop],fallback))+'</section>').join('')+extra.map(({s,i})=>'<section id="extra-'+i+'"><h2>'+esc(s.title||'Additional section')+'</h2>'+text(s.body,'Additional project content.')+'</section>').join('');
    const meta=[['Organization',p.organization],['Role',p.role],['Duration',p.duration],['Category',p.category]].map(([k,v])=>'<div><span>'+k+'</span><strong>'+esc(v||'Not specified')+'</strong></div>').join('');
    return '<div class="page-top"><div class="shell"><a class="breadcrumb" href="projects.html">Projects /</a><h1>'+esc(p.title||'Untitled project')+'</h1><div class="metadata">'+meta+'</div></div></div><div class="shell section'+(nav?' project-layout':'')+'">'+(nav?'<aside class="project-nav"><h3>On this page</h3>'+nav+'</aside>':'')+'<article class="project-sections">'+img(p.cover,p.title,'project-detail-cover','Main project image')+body+'<div class="actions" style="margin-top:28px"><a class="btn secondary" href="projects.html">All projects</a>'+(d.projects[index+1]?'<a class="btn" href="'+projectUrl(d.projects[index+1])+'">Next project</a>':'')+'</div></article></div>';
  };
  const resume=d=>{
    const file=safePdf(d.resume.file), fileName=d.resume.name||'resume.pdf';
    return title('Résumé','View and download the latest résumé.')+'<div class="shell section"><div class="section-head"><div><h2>Résumé PDF</h2></div>'+(file?'<a class="btn" href="'+esc(file)+'" download="'+esc(fileName)+'">Download PDF</a>':'')+'</div><div class="resume-preview">'+(file?'<iframe title="Résumé PDF preview" src="'+esc(file)+'"></iframe>':'<div class="doc-empty">'+svg('doc')+'<h2>Résumé placeholder</h2><p>The résumé PDF will appear here after it is added.</p></div>')+'</div></div>';
  };
  const contact=d=>{
    const c=d.contact;
    const items=[['Email','mail',c.email,c.email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)?'mailto:'+c.email:''],['LinkedIn','link',c.linkedin,safeHttp(c.linkedin)],...(nonempty(c.phone)?[['Phone','phone',c.phone,safePhone(c.phone)]]:[])];
    return title('Contact','Professional contact information.')+'<div class="shell section content-grid"><div class="contact-list">'+items.map(([name,icon,value,url])=>'<div class="contact-item"><span class="contact-icon">'+svg(icon)+'</span><div><h3>'+name+'</h3>'+(url?'<a href="'+esc(url)+'" '+(url.startsWith('http')?'target="_blank" rel="noopener noreferrer"':'')+'>'+esc(value)+'</a>':'<p>'+esc(value||name+' placeholder')+'</p>')+'</div></div>').join('')+'</div><aside><div class="aside-card"><h3>Contact summary</h3>'+text(c.message,'Professional availability and contact introduction.')+'</div></aside></div>';
  };
  function updateCardPreviews(){
    document.querySelectorAll('.project-card-summary').forEach(p=>p.classList.toggle('is-overflowing',p.scrollHeight>p.clientHeight+1));
  }
  const bind=(d)=>{
    if(page==='index'||page==='projects'){
      requestAnimationFrame(updateCardPreviews);
      window.addEventListener('resize',updateCardPreviews,{passive:true});
    }
    if(page==='index'){
      const anchors=[...document.querySelectorAll('.nav a[data-anchor]')];
      const sections=anchors.map(a=>[a,document.getElementById(a.dataset.anchor)]).filter(x=>x[1]);
      function activeSection(){let current=sections[0]?.[0];for(const [a,section] of sections){if(section.getBoundingClientRect().top<=Math.max(145,innerHeight*.28))current=a;}if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-4)current=sections[sections.length-1]?.[0];for(const [a] of sections){a.classList.toggle('active',a===current);if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}}
      window.addEventListener('scroll',activeSection,{passive:true});window.addEventListener('resize',activeSection);
      requestAnimationFrame(()=>{const id=location.hash.slice(1);const target=sections.find(([a])=>a.dataset.anchor===id)?.[1];if(target)target.scrollIntoView({behavior:'instant'});activeSection();});
    }
    if(page==='projects'){
      let category='',q='';
      const grid=document.getElementById('project-grid'), buttons=[...document.querySelectorAll('[data-category]')];
      const update=()=>{const matches=d.projects.filter(p=>(!category||p.category===category)&&[p.title,p.category,p.organization,p.summary].join(' ').toLowerCase().includes(q.toLowerCase()));grid.innerHTML=matches.length?matches.map(card).join(''):'<p class="empty-text">No matching projects.</p>';requestAnimationFrame(updateCardPreviews);};
      buttons.forEach(b=>b.onclick=()=>{category=b.dataset.category;buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));update();});
      document.getElementById('project-search').addEventListener('input',e=>{q=e.target.value;update();});
    }
    const lb=document.getElementById('lightbox');
    [...document.querySelectorAll('.gallery-item')].forEach(b=>b.addEventListener('click',()=>{lb.querySelector('img').src=b.dataset.image;lb.querySelector('img').alt=b.dataset.caption;lb.querySelector('p').textContent=b.dataset.caption;lb.showModal();}));
    lb.querySelector('button').onclick=()=>lb.close();lb.addEventListener('click',e=>{if(e.target===lb)lb.close();});
  };
  function render(d){header(d);if(page==='editor')return; const views={index:home,about,experience,projects,project,resume,contact};document.getElementById('main').innerHTML=(views[page]||home)(d);bind(d);const label=page==='project'?(d.projects.find(p=>p.id===new URLSearchParams(location.search).get('id'))?.title||'Project'):({index:'Home',about:'About',experience:'Experience',projects:'Projects',resume:'Résumé',contact:'Contact'}[page]||'Portfolio');document.title=label+' — '+(d.profile.name||'Engineering Portfolio');}
  const initial=clone(window.PORTFOLIO_CONTENT);
  window.Portfolio={esc,clone,safeImage,safePdf,render,initial, draftMode};
  window.portfolioReady=(async()=>{let data=clone(initial);if(draftMode){try{const local=await PortfolioStorage.get();if(local&&local.profile&&Array.isArray(local.projects))data=local;}catch(e){console.warn('Draft storage unavailable:',e.message);}}render(data);return data;})();
})();
