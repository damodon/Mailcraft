/**
 * Email Template Editor - Main JavaScript
 * Proof of Concept Implementation
 */

const EditorState = {
    template: {
        name: 'Untitled Template',
        subject: '',
        preheader: '',
        settings: {
            contentWidth: 600,
            bodyBgColor: '#f4f4f4',
            contentBgColor: '#ffffff',
            defaultFont: 'Arial, sans-serif',
            defaultFontSize: 16,
            defaultTextColor: '#333333',
            defaultLinkColor: '#0066cc',
            defaultLinkHoverColor: '#0052a3',
            defaultLinkUnderline: 'underline',
            defaultLinkWeight: 'normal'
        },
        sections: []
    },
    selectedElement: null,
    viewport: 'desktop',
    history: [],
    historyIndex: -1,
    isDragging: false,
    dragData: null
};

let elementIdCounter = 0;
function generateId() { return `el-${++elementIdCounter}`; }

function saveState() {
    EditorState.history = EditorState.history.slice(0, EditorState.historyIndex + 1);
    EditorState.history.push(JSON.parse(JSON.stringify(EditorState.template)));
    EditorState.historyIndex++;
    if (EditorState.history.length > 50) { EditorState.history.shift(); EditorState.historyIndex--; }
    updateHistoryButtons();
}

function undo() {
    if (EditorState.historyIndex > 0) {
        EditorState.historyIndex--;
        EditorState.template = JSON.parse(JSON.stringify(EditorState.history[EditorState.historyIndex]));
        renderCanvas(); updateHistoryButtons(); deselectElement();
    }
}

function redo() {
    if (EditorState.historyIndex < EditorState.history.length - 1) {
        EditorState.historyIndex++;
        EditorState.template = JSON.parse(JSON.stringify(EditorState.history[EditorState.historyIndex]));
        renderCanvas(); updateHistoryButtons(); deselectElement();
    }
}

function updateHistoryButtons() {
    document.getElementById('undoBtn').disabled = EditorState.historyIndex <= 0;
    document.getElementById('redoBtn').disabled = EditorState.historyIndex >= EditorState.history.length - 1;
}

function createElement(type) {
    const id = generateId();
    const base = { id, type };
    
    // Define column layout configurations
    const columnLayouts = {
        'row-1': [100],
        'row-2-equal': [50, 50],
        'row-2-left': [70, 30],
        'row-2-right': [30, 70],
        'row-2-sidebar': [75, 25],
        'row-3-equal': [33.33, 33.33, 33.34],
        'row-3-wide-center': [25, 50, 25],
        'row-4-equal': [25, 25, 25, 25],
        'row-5-equal': [20, 20, 20, 20, 20],
        'row-6-equal': [16.66, 16.66, 16.66, 16.66, 16.66, 16.7]
    };
    
    switch (type) {
        case 'section': 
            return { ...base, name: 'Section', backgroundColor: '#ffffff', padding: { top: 20, right: 20, bottom: 20, left: 20 }, children: [] };
        
        case 'row-1':
        case 'row-2-equal':
        case 'row-2-left':
        case 'row-2-right':
        case 'row-2-sidebar':
        case 'row-3-equal':
        case 'row-3-wide-center':
        case 'row-4-equal':
        case 'row-5-equal':
        case 'row-6-equal':
            const widths = columnLayouts[type] || [100];
            const columns = widths.map(width => ({ id: generateId(), width, children: [] }));
            return { ...base, type: 'row', layoutType: type, columns, gutter: 10, verticalAlign: 'top', backgroundColor: 'transparent', mobileStack: true };
        
        case 'text': 
            return { ...base, content: '<p>Click to edit this text.</p>', fontSize: 16, lineHeight: 1.6, textColor: '#333333', backgroundColor: 'transparent', padding: { top: 10, right: 10, bottom: 10, left: 10 }, textAlign: 'left' };
        case 'image': 
            return { ...base, src: '', alt: 'Image', width: 'auto', alignment: 'center', linkUrl: '', padding: { top: 10, right: 10, bottom: 10, left: 10 } };
        case 'button': 
            return { ...base, text: 'Click Here', url: '#', backgroundColor: '#6366f1', textColor: '#ffffff', borderRadius: 6, padding: { top: 12, right: 28, bottom: 12, left: 28 }, alignment: 'center', fullWidth: false };
        case 'social': 
            return { ...base, platforms: [{ name: 'facebook', url: '#', enabled: true }, { name: 'twitter', url: '#', enabled: true }, { name: 'instagram', url: '#', enabled: true }, { name: 'linkedin', url: '#', enabled: true }], iconSize: 36, spacing: 12, alignment: 'center' };
        case 'divider': 
            return { ...base, style: 'solid', thickness: 1, color: '#dddddd', width: 100, margin: { top: 15, bottom: 15 } };
        case 'spacer': 
            return { ...base, height: 40, mobileHeight: 20 };
        default: 
            return base;
    }
}

function renderCanvas() {
    const emailBody = document.getElementById('emailBody');
    const emptyState = document.getElementById('emptyState');
    const settings = EditorState.template.settings;
    emailBody.style.backgroundColor = settings.contentBgColor;
    emailBody.style.fontFamily = settings.defaultFont;
    emailBody.style.fontSize = settings.defaultFontSize + 'px';
    emailBody.style.color = settings.defaultTextColor;
    document.querySelector('.canvas-wrapper').style.backgroundColor = settings.bodyBgColor;
    document.getElementById('canvas').style.maxWidth = EditorState.viewport === 'mobile' ? '375px' : (settings.contentWidth + 100) + 'px';
    
    // Apply link styles via CSS custom properties
    emailBody.style.setProperty('--link-color', settings.defaultLinkColor);
    emailBody.style.setProperty('--link-hover-color', settings.defaultLinkHoverColor);
    emailBody.style.setProperty('--link-underline', settings.defaultLinkUnderline === 'none' ? 'none' : 'underline');
    emailBody.style.setProperty('--link-hover-underline', settings.defaultLinkUnderline === 'hover' ? 'underline' : (settings.defaultLinkUnderline === 'none' ? 'none' : 'underline'));
    emailBody.style.setProperty('--link-weight', settings.defaultLinkWeight);
    
    emailBody.querySelectorAll('.email-section').forEach(s => s.remove());
    if (EditorState.template.sections.length === 0) {
        emptyState.style.display = 'flex';
    } else {
        emptyState.style.display = 'none';
        EditorState.template.sections.forEach(section => emailBody.appendChild(renderSection(section)));
    }
}

function renderSection(section) {
    const div = document.createElement('div');
    div.className = 'email-section';
    div.dataset.id = section.id;
    div.style.backgroundColor = section.backgroundColor;
    div.style.padding = `${section.padding.top}px ${section.padding.right}px ${section.padding.bottom}px ${section.padding.left}px`;
    section.children.forEach(child => div.appendChild(child.type === 'row' ? renderRow(child) : renderElement(child)));
    if (section.children.length === 0) {
        const dz = document.createElement('div');
        dz.style.cssText = 'min-height:80px;display:flex;align-items:center;justify-content:center;color:#999;font-size:13px;border:2px dashed #ddd;margin:10px;border-radius:4px;';
        dz.textContent = 'Drop content here';
        div.appendChild(dz);
    }
    setupElementEvents(div, section);
    return div;
}

function renderRow(row) {
    const table = document.createElement('div');
    table.className = 'email-row';
    if (row.mobileStack === false) {
        table.classList.add('no-stack');
    }
    table.dataset.id = row.id;
    row.columns.forEach(column => {
        const col = document.createElement('div');
        col.className = 'email-column';
        col.dataset.id = column.id;
        col.style.width = column.width + '%';
        
        // Always set up drop events for columns
        setupColumnDropEvents(col, column.id);
        
        if (column.children.length === 0) {
            col.classList.add('empty');
            // Add a spacer div to ensure minimum height
            const spacer = document.createElement('div');
            spacer.className = 'email-column-inner';
            col.appendChild(spacer);
        } else {
            column.children.forEach(child => col.appendChild(renderElement(child)));
        }
        
        // Make column clickable to select the row
        col.addEventListener('click', (e) => {
            if (e.target === col || e.target.classList.contains('email-column-inner') || col.classList.contains('empty')) {
                e.stopPropagation();
                selectElement(row.id, 'row');
            }
        });
        
        table.appendChild(col);
    });
    setupElementEvents(table, row);
    return table;
}

function renderElement(element) {
    let el;
    switch (element.type) {
        case 'text': el = renderTextElement(element); break;
        case 'image': el = renderImageElement(element); break;
        case 'button': el = renderButtonElement(element); break;
        case 'social': el = renderSocialElement(element); break;
        case 'divider': el = renderDividerElement(element); break;
        case 'spacer': el = renderSpacerElement(element); break;
        default: el = document.createElement('div'); el.textContent = 'Unknown';
    }
    el.dataset.id = element.id;
    el.dataset.type = element.type;
    setupElementEvents(el, element);
    return el;
}

function renderTextElement(el) {
    const div = document.createElement('div');
    div.className = 'email-element email-text';
    div.innerHTML = el.content;
    div.style.cssText = `font-size:${el.fontSize}px;line-height:${el.lineHeight};color:${el.textColor};text-align:${el.textAlign};padding:${el.padding.top}px ${el.padding.right}px ${el.padding.bottom}px ${el.padding.left}px;`;
    if (el.backgroundColor !== 'transparent') div.style.backgroundColor = el.backgroundColor;
    return div;
}

function renderImageElement(el) {
    const div = document.createElement('div');
    div.className = 'email-element email-image';
    div.style.cssText = `text-align:${el.alignment};padding:${el.padding.top}px ${el.padding.right}px ${el.padding.bottom}px ${el.padding.left}px;`;
    if (el.src) {
        const img = document.createElement('img');
        img.src = el.src; img.alt = el.alt;
        if (el.width !== 'auto') img.style.width = el.width + 'px';
        div.appendChild(img);
    } else {
        div.classList.add('placeholder');
        div.innerHTML = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg><span>Click to add image</span>';
    }
    return div;
}

function renderButtonElement(el) {
    const div = document.createElement('div');
    div.className = 'email-element email-button';
    div.style.textAlign = el.alignment;
    const btn = document.createElement('a');
    btn.href = el.url; btn.textContent = el.text;
    btn.style.cssText = `background-color:${el.backgroundColor};color:${el.textColor};border-radius:${el.borderRadius}px;padding:${el.padding.top}px ${el.padding.right}px ${el.padding.bottom}px ${el.padding.left}px;`;
    if (el.fullWidth) btn.style.cssText += 'display:block;width:100%;text-align:center;';
    btn.onclick = e => e.preventDefault();
    div.appendChild(btn);
    return div;
}

function renderSocialElement(el) {
    const div = document.createElement('div');
    div.className = 'email-element email-social';
    div.style.textAlign = el.alignment;
    const icons = document.createElement('div');
    icons.className = 'social-icons';
    icons.style.gap = el.spacing + 'px';
    const svgs = {
        facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>',
        twitter: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/></svg>',
        instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/></svg>',
        linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>'
    };
    el.platforms.filter(p => p.enabled).forEach(p => {
        const link = document.createElement('a');
        link.className = `social-icon ${p.name}`;
        link.href = p.url;
        link.style.cssText = `width:${el.iconSize}px;height:${el.iconSize}px;`;
        link.innerHTML = svgs[p.name] || '';
        link.onclick = e => e.preventDefault();
        icons.appendChild(link);
    });
    div.appendChild(icons);
    return div;
}

function renderDividerElement(el) {
    const div = document.createElement('div');
    div.className = 'email-element email-divider';
    div.style.padding = `${el.margin.top}px 20px ${el.margin.bottom}px`;
    const hr = document.createElement('hr');
    hr.style.cssText = `height:${el.thickness}px;background:${el.color};width:${el.width}%;margin:0 auto;border:none;`;
    if (el.style !== 'solid') hr.style.cssText = `background:none;border-top:${el.thickness}px ${el.style} ${el.color};width:${el.width}%;margin:0 auto;height:0;`;
    div.appendChild(hr);
    return div;
}

function renderSpacerElement(el) {
    const div = document.createElement('div');
    div.className = 'email-element email-spacer';
    div.style.height = el.height + 'px';
    div.dataset.height = el.height + 'px';
    return div;
}

function setupElementEvents(el, data) {
    el.addEventListener('click', e => { e.stopPropagation(); selectElement(data.id, data.type); });
    el.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); selectElement(data.id, data.type); showContextMenu(e.clientX, e.clientY, data); });
    if (data.type === 'text') el.addEventListener('dblclick', e => { e.stopPropagation(); enableTextEditing(el, data); });
}

function setupColumnDropEvents(col, columnId) {
    col.addEventListener('dragenter', e => { 
        e.preventDefault(); 
        if (EditorState.isDragging && ['text','image','button','social','divider','spacer'].includes(EditorState.dragData.type)) {
            col.classList.add('drop-target'); 
        }
    });
    col.addEventListener('dragover', e => { 
        e.preventDefault(); 
        if (EditorState.isDragging && ['text','image','button','social','divider','spacer'].includes(EditorState.dragData.type)) {
            col.classList.add('drop-target'); 
        }
    });
    col.addEventListener('dragleave', (e) => {
        // Only remove if we're actually leaving the column (not entering a child)
        if (!col.contains(e.relatedTarget)) {
            col.classList.remove('drop-target');
        }
    });
    col.addEventListener('drop', e => {
        e.preventDefault(); 
        e.stopPropagation();
        col.classList.remove('drop-target');
        if (EditorState.dragData && ['text','image','button','social','divider','spacer'].includes(EditorState.dragData.type)) {
            addElementToColumn(columnId, createElement(EditorState.dragData.type));
        }
    });
}

function selectElement(id, type) {
    document.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));
    const el = document.querySelector(`[data-id="${id}"]`);
    if (el) { 
        el.classList.add('selected'); 
        EditorState.selectedElement = findElementById(id); 
        updateBreadcrumb(id); 
        if (EditorState.selectedElement) {
            showElementProperties(EditorState.selectedElement);
        } else {
            showTemplateProperties();
        }
    }
}

function deselectElement() {
    document.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));
    EditorState.selectedElement = null; updateBreadcrumb(null); showTemplateProperties();
}

function findElementById(id, elements = null) {
    if (!elements) {
        for (const s of EditorState.template.sections) {
            if (s.id === id) return s;
            const f = findElementById(id, s.children);
            if (f) return f;
        }
        return null;
    }
    for (const el of elements) {
        if (el.id === id) return el;
        if (el.type === 'row' && el.columns) {
            for (const c of el.columns) {
                if (c.id === id) return c;
                const f = findElementById(id, c.children);
                if (f) return f;
            }
        }
        if (el.children) { const f = findElementById(id, el.children); if (f) return f; }
    }
    return null;
}

function addElementToColumn(columnId, element) {
    for (const s of EditorState.template.sections) {
        for (const c of s.children) {
            if (c.type === 'row') {
                for (const col of c.columns) {
                    if (col.id === columnId) { col.children.push(element); saveState(); renderCanvas(); selectElement(element.id, element.type); return; }
                }
            }
        }
    }
}

function updateBreadcrumb(elementId) {
    const bc = document.getElementById('breadcrumb');
    bc.innerHTML = '<span class="breadcrumb-item" data-level="template">Template</span>';
    if (!elementId) return;
    const path = [];
    function find(id, els, cp) {
        for (const el of els) {
            if (el.id === id) { path.push(...cp, el); return true; }
            if (el.type === 'row' && el.columns) { 
                for (const c of el.columns) {
                    // Don't add column to path, just search its children
                    if (c.id === id) { path.push(...cp, el); return true; }
                    if (find(id, c.children, [...cp, el])) return true;
                }
            }
            if (el.children && find(id, el.children, [...cp, el])) return true;
        }
        return false;
    }
    find(elementId, EditorState.template.sections, []);
    
    path.forEach(item => {
        const span = document.createElement('span');
        span.className = 'breadcrumb-item';
        // Handle items that might not have a type (like columns)
        const label = item.name || (item.type ? item.type.charAt(0).toUpperCase() + item.type.slice(1) : 'Column');
        span.textContent = label;
        span.addEventListener('click', () => selectElement(item.id, item.type || 'column'));
        bc.appendChild(span);
    });
}

function enableTextEditing(el, data) {
    el.contentEditable = true; el.focus();
    const range = document.createRange(); range.selectNodeContents(el);
    const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
    showFormattingToolbar(el);
    const save = () => { el.contentEditable = false; data.content = el.innerHTML; saveState(); hideFormattingToolbar(); };
    el.addEventListener('blur', save, { once: true });
}

function showFormattingToolbar(el) { const t = document.getElementById('formattingToolbar'); t.classList.add('visible'); positionFormattingToolbar(el); }
function positionFormattingToolbar(el) { const t = document.getElementById('formattingToolbar'); const r = el.getBoundingClientRect(); t.style.left = r.left + 'px'; t.style.top = (r.top - 50) + 'px'; }
function hideFormattingToolbar() { document.getElementById('formattingToolbar').classList.remove('visible'); }

function showTemplateProperties() { document.getElementById('templateProperties').style.display = 'block'; document.getElementById('elementProperties').style.display = 'none'; }

function showElementProperties(element) {
    document.getElementById('templateProperties').style.display = 'none';
    const panel = document.getElementById('elementProperties');
    panel.style.display = 'block'; panel.innerHTML = '';
    if (!element) return;
    const props = document.createElement('div');
    props.innerHTML = `<div class="property-group"><h4>${element.type.charAt(0).toUpperCase() + element.type.slice(1)} Properties</h4></div>`;
    
    switch (element.type) {
        case 'section': props.appendChild(createSectionProps(element)); break;
        case 'row': props.appendChild(createRowProps(element)); break;
        case 'text': props.appendChild(createTextProps(element)); break;
        case 'image': props.appendChild(createImageProps(element)); break;
        case 'button': props.appendChild(createButtonProps(element)); break;
        case 'social': props.appendChild(createSocialProps(element)); break;
        case 'divider': props.appendChild(createDividerProps(element)); break;
        case 'spacer': props.appendChild(createSpacerProps(element)); break;
    }
    
    const actions = document.createElement('div');
    actions.className = 'element-actions';
    actions.innerHTML = `<button class="action-btn" onclick="duplicateElement('${element.id}')">Duplicate</button><button class="action-btn danger" onclick="deleteElement('${element.id}')">Delete</button>`;
    props.appendChild(actions);
    panel.appendChild(props);
}

function propRow(label, html) { const r = document.createElement('div'); r.className = 'property-row'; r.innerHTML = `<label>${label}</label>${html}`; return r; }

function colorInput(id, val, onChange) {
    const r = document.createElement('div'); r.className = 'property-row';
    r.innerHTML = `<label>${id.replace(/([A-Z])/g, ' $1').trim()}</label><div class="color-input"><input type="color" value="${val}"><input type="text" class="color-text" value="${val}"></div>`;
    const ci = r.querySelector('input[type="color"]'), ti = r.querySelector('.color-text');
    ci.addEventListener('input', e => { ti.value = e.target.value; onChange(e.target.value); });
    ti.addEventListener('change', e => { ci.value = e.target.value; onChange(e.target.value); });
    return r;
}

function createSectionProps(el) {
    const g = document.createElement('div'); g.className = 'property-group';
    g.appendChild(colorInput('backgroundColor', el.backgroundColor, v => { el.backgroundColor = v; saveState(); renderCanvas(); selectElement(el.id, el.type); }));
    return g;
}

function createRowProps(el) {
    const g = document.createElement('div'); g.className = 'property-group';
    
    // Column Gap
    const gr = propRow('Column Gap', `<div class="input-with-unit"><input type="number" value="${el.gutter}" min="0" max="50"><span class="unit">px</span></div>`);
    gr.querySelector('input').addEventListener('change', e => { el.gutter = parseInt(e.target.value) || 0; saveState(); renderCanvas(); selectElement(el.id, el.type); });
    g.appendChild(gr);
    
    // Vertical Alignment
    const va = propRow('Vertical Align', `<select><option value="top" ${el.verticalAlign==='top'?'selected':''}>Top</option><option value="middle" ${el.verticalAlign==='middle'?'selected':''}>Middle</option><option value="bottom" ${el.verticalAlign==='bottom'?'selected':''}>Bottom</option></select>`);
    va.querySelector('select').addEventListener('change', e => { el.verticalAlign = e.target.value; saveState(); renderCanvas(); selectElement(el.id, el.type); });
    g.appendChild(va);
    
    // Stack on Mobile toggle
    const mobileStack = el.mobileStack !== false; // Default to true
    const stackRow = document.createElement('div');
    stackRow.className = 'property-row toggle-row';
    stackRow.innerHTML = `
        <label>Stack on Mobile</label>
        <label class="toggle-switch">
            <input type="checkbox" ${mobileStack ? 'checked' : ''}>
            <span class="toggle-slider"></span>
        </label>
    `;
    stackRow.querySelector('input').addEventListener('change', e => { 
        el.mobileStack = e.target.checked; 
        saveState(); renderCanvas(); selectElement(el.id, el.type); 
    });
    g.appendChild(stackRow);
    
    // Column Widths
    const colGroup = document.createElement('div'); 
    colGroup.className = 'property-group';
    colGroup.innerHTML = '<h4>Column Widths</h4>';
    
    el.columns.forEach((col, index) => {
        const colRow = propRow(`Column ${index + 1}`, `<div class="input-with-unit"><input type="number" value="${Math.round(col.width)}" min="10" max="90" data-col-index="${index}"><span class="unit">%</span></div>`);
        colRow.querySelector('input').addEventListener('change', e => {
            const newWidth = parseInt(e.target.value) || 25;
            const oldWidth = col.width;
            const diff = newWidth - oldWidth;
            
            // Adjust other columns proportionally
            const otherCols = el.columns.filter((_, i) => i !== index);
            const totalOtherWidth = otherCols.reduce((sum, c) => sum + c.width, 0);
            
            if (totalOtherWidth > 0) {
                otherCols.forEach(c => {
                    c.width = c.width - (diff * (c.width / totalOtherWidth));
                    c.width = Math.max(10, Math.min(90, c.width)); // Clamp between 10-90%
                });
            }
            
            col.width = newWidth;
            saveState(); renderCanvas(); selectElement(el.id, el.type);
        });
        colGroup.appendChild(colRow);
    });
    
    g.appendChild(colGroup);
    return g;
}

function createTextProps(el) {
    const g = document.createElement('div'); g.className = 'property-group';
    const fs = propRow('Font Size', `<div class="input-with-unit"><input type="number" value="${el.fontSize}" min="10" max="72"><span class="unit">px</span></div>`);
    fs.querySelector('input').addEventListener('change', e => { el.fontSize = parseInt(e.target.value) || 16; saveState(); renderCanvas(); selectElement(el.id, el.type); });
    g.appendChild(fs);
    g.appendChild(colorInput('textColor', el.textColor, v => { el.textColor = v; saveState(); renderCanvas(); selectElement(el.id, el.type); }));
    const al = propRow('Alignment', `<select><option value="left" ${el.textAlign==='left'?'selected':''}>Left</option><option value="center" ${el.textAlign==='center'?'selected':''}>Center</option><option value="right" ${el.textAlign==='right'?'selected':''}>Right</option></select>`);
    al.querySelector('select').addEventListener('change', e => { el.textAlign = e.target.value; saveState(); renderCanvas(); selectElement(el.id, el.type); });
    g.appendChild(al);
    return g;
}

function createImageProps(el) {
    const g = document.createElement('div'); g.className = 'property-group';
    const src = propRow('Image URL', `<input type="url" value="${el.src}" placeholder="https://...">`);
    src.querySelector('input').addEventListener('change', e => { el.src = e.target.value; saveState(); renderCanvas(); selectElement(el.id, el.type); });
    g.appendChild(src);
    const alt = propRow('Alt Text', `<input type="text" value="${el.alt}" placeholder="Description">`);
    alt.querySelector('input').addEventListener('change', e => { el.alt = e.target.value; saveState(); });
    g.appendChild(alt);
    return g;
}

function createButtonProps(el) {
    const g = document.createElement('div'); g.className = 'property-group';
    const tx = propRow('Button Text', `<input type="text" value="${el.text}">`);
    tx.querySelector('input').addEventListener('change', e => { el.text = e.target.value; saveState(); renderCanvas(); selectElement(el.id, el.type); });
    g.appendChild(tx);
    const url = propRow('Link URL', `<input type="url" value="${el.url}" placeholder="https://...">`);
    url.querySelector('input').addEventListener('change', e => { el.url = e.target.value; saveState(); renderCanvas(); selectElement(el.id, el.type); });
    g.appendChild(url);
    g.appendChild(colorInput('backgroundColor', el.backgroundColor, v => { el.backgroundColor = v; saveState(); renderCanvas(); selectElement(el.id, el.type); }));
    g.appendChild(colorInput('textColor', el.textColor, v => { el.textColor = v; saveState(); renderCanvas(); selectElement(el.id, el.type); }));
    return g;
}

function createSocialProps(el) {
    const g = document.createElement('div'); g.className = 'property-group';
    const sz = propRow('Icon Size', `<div class="input-with-unit"><input type="number" value="${el.iconSize}" min="20" max="60"><span class="unit">px</span></div>`);
    sz.querySelector('input').addEventListener('change', e => { el.iconSize = parseInt(e.target.value) || 36; saveState(); renderCanvas(); selectElement(el.id, el.type); });
    g.appendChild(sz);
    return g;
}

function createDividerProps(el) {
    const g = document.createElement('div'); g.className = 'property-group';
    const st = propRow('Style', `<select><option value="solid" ${el.style==='solid'?'selected':''}>Solid</option><option value="dashed" ${el.style==='dashed'?'selected':''}>Dashed</option><option value="dotted" ${el.style==='dotted'?'selected':''}>Dotted</option></select>`);
    st.querySelector('select').addEventListener('change', e => { el.style = e.target.value; saveState(); renderCanvas(); selectElement(el.id, el.type); });
    g.appendChild(st);
    g.appendChild(colorInput('color', el.color, v => { el.color = v; saveState(); renderCanvas(); selectElement(el.id, el.type); }));
    return g;
}

function createSpacerProps(el) {
    const g = document.createElement('div'); g.className = 'property-group';
    const h = propRow('Height', `<div class="input-with-unit"><input type="number" value="${el.height}" min="10" max="200"><span class="unit">px</span></div>`);
    h.querySelector('input').addEventListener('change', e => { el.height = parseInt(e.target.value) || 40; saveState(); renderCanvas(); selectElement(el.id, el.type); });
    g.appendChild(h);
    return g;
}

function showContextMenu(x, y, element) {
    const menu = document.getElementById('contextMenu');
    menu.classList.add('visible'); menu.style.left = x + 'px'; menu.style.top = y + 'px'; menu.dataset.elementId = element.id;
}
function hideContextMenu() { document.getElementById('contextMenu').classList.remove('visible'); }

function duplicateElement(id) {
    function findDup(els) {
        for (let i = 0; i < els.length; i++) {
            if (els[i].id === id) { const clone = JSON.parse(JSON.stringify(els[i])); reassignIds(clone); els.splice(i + 1, 0, clone); return true; }
            if (els[i].type === 'row' && els[i].columns) { for (const c of els[i].columns) if (findDup(c.children)) return true; }
            if (els[i].children && findDup(els[i].children)) return true;
        }
        return false;
    }
    findDup(EditorState.template.sections); saveState(); renderCanvas();
}

function reassignIds(el) {
    el.id = generateId();
    if (el.columns) el.columns.forEach(c => { c.id = generateId(); c.children.forEach(reassignIds); });
    if (el.children) el.children.forEach(reassignIds);
}

function deleteElement(id) {
    function findDel(els) {
        for (let i = 0; i < els.length; i++) {
            if (els[i].id === id) { els.splice(i, 1); return true; }
            if (els[i].type === 'row' && els[i].columns) { for (const c of els[i].columns) if (findDel(c.children)) return true; }
            if (els[i].children && findDel(els[i].children)) return true;
        }
        return false;
    }
    findDel(EditorState.template.sections); saveState(); renderCanvas(); deselectElement();
}

function moveElement(id, dir) {
    function findMove(els) {
        for (let i = 0; i < els.length; i++) {
            if (els[i].id === id) {
                const ni = dir === 'up' ? i - 1 : i + 1;
                if (ni >= 0 && ni < els.length) { [els[i], els[ni]] = [els[ni], els[i]]; return true; }
                return false;
            }
            if (els[i].type === 'row' && els[i].columns) { for (const c of els[i].columns) if (findMove(c.children)) return true; }
            if (els[i].children && findMove(els[i].children)) return true;
        }
        return false;
    }
    findMove(EditorState.template.sections); saveState(); renderCanvas();
}

function initDragAndDrop() {
    document.querySelectorAll('.content-item').forEach(item => {
        item.addEventListener('dragstart', e => { EditorState.isDragging = true; EditorState.dragData = { type: item.dataset.type }; item.classList.add('dragging'); });
        item.addEventListener('dragend', () => { EditorState.isDragging = false; EditorState.dragData = null; item.classList.remove('dragging'); document.querySelectorAll('.drop-target').forEach(el => el.classList.remove('drop-target')); });
    });
    const body = document.getElementById('emailBody');
    body.addEventListener('dragover', e => { 
        e.preventDefault(); 
        if (EditorState.isDragging) body.classList.add('drop-target'); 
    });
    body.addEventListener('dragleave', e => { if (e.target === body) body.classList.remove('drop-target'); });
    body.addEventListener('drop', e => {
        e.preventDefault(); body.classList.remove('drop-target');
        if (!EditorState.dragData) return;
        const type = EditorState.dragData.type;
        
        if (type === 'section') { 
            const section = createElement('section');
            EditorState.template.sections.push(section); 
            saveState(); renderCanvas();
            selectElement(section.id, 'section');
        }
        else if (type.startsWith('row-')) {
            // Create section if none exist
            if (EditorState.template.sections.length === 0) { 
                const s = createElement('section'); 
                const row = createElement(type);
                s.children.push(row); 
                EditorState.template.sections.push(s);
                saveState(); renderCanvas();
                selectElement(row.id, 'row');
            }
            else {
                const row = createElement(type);
                EditorState.template.sections[EditorState.template.sections.length - 1].children.push(row);
                saveState(); renderCanvas();
                selectElement(row.id, 'row');
            }
        } 
        else if (['text','image','button','social','divider','spacer'].includes(type)) {
            // Always auto-create section and row for content types
            const el = createElement(type);
            
            if (EditorState.template.sections.length === 0) {
                // No sections - create section with row
                const s = createElement('section');
                const r = createElement('row-1');
                r.columns[0].children.push(el);
                s.children.push(r);
                EditorState.template.sections.push(s);
            } else {
                // Has sections - add to last section, create new row
                const lastSection = EditorState.template.sections[EditorState.template.sections.length - 1];
                const r = createElement('row-1');
                r.columns[0].children.push(el);
                lastSection.children.push(r);
            }
            saveState(); renderCanvas(); 
            selectElement(el.id, type);
        }
    });
}

function generateEmailHTML() {
    const s = EditorState.template.settings;
    const linkUnderline = s.defaultLinkUnderline === 'none' ? 'none' : 'underline';
    const linkHoverUnderline = s.defaultLinkUnderline === 'hover' ? 'underline' : linkUnderline;
    
    let html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${EditorState.template.subject||'Email'}</title><style>body{margin:0;padding:0;}a{color:${s.defaultLinkColor};text-decoration:${linkUnderline};font-weight:${s.defaultLinkWeight};}a:hover{color:${s.defaultLinkHoverColor};text-decoration:${linkHoverUnderline};}@media(max-width:600px){.mobile-stack{display:block!important;width:100%!important;}.mobile-stack td.stackable{display:block!important;width:100%!important;}}</style></head><body style="margin:0;padding:0;background:${s.bodyBgColor};font-family:${s.defaultFont};font-size:${s.defaultFontSize}px;color:${s.defaultTextColor};">`;
    if (EditorState.template.preheader) html += `<div style="display:none;">${EditorState.template.preheader}</div>`;
    html += `<table width="100%" style="background:${s.bodyBgColor};"><tr><td align="center" style="padding:20px 0;"><table width="${s.contentWidth}" style="max-width:${s.contentWidth}px;background:${s.contentBgColor};">`;
    EditorState.template.sections.forEach(sec => {
        html += `<tr><td style="background:${sec.backgroundColor};padding:${sec.padding.top}px ${sec.padding.right}px ${sec.padding.bottom}px ${sec.padding.left}px;">`;
        sec.children.forEach(child => {
            if (child.type === 'row') {
                const stackClass = child.mobileStack !== false ? 'mobile-stack' : '';
                const cellClass = child.mobileStack !== false ? 'stackable' : '';
                html += `<table class="${stackClass}" width="100%"><tr>`;
                child.columns.forEach((col, i) => {
                    html += `<td class="${cellClass}" width="${col.width}%" style="vertical-align:${child.verticalAlign};padding-right:${i < child.columns.length - 1 ? child.gutter : 0}px;">`;
                    col.children.forEach(el => html += genElHTML(el));
                    html += '</td>';
                });
                html += '</tr></table>';
            } else html += genElHTML(child);
        });
        html += '</td></tr>';
    });
    html += '</table></td></tr></table></body></html>';
    return html;
}

function genElHTML(el) {
    switch (el.type) {
        case 'text': return `<div style="font-size:${el.fontSize}px;line-height:${el.lineHeight};color:${el.textColor};text-align:${el.textAlign};padding:${el.padding.top}px ${el.padding.right}px ${el.padding.bottom}px ${el.padding.left}px;">${el.content}</div>`;
        case 'image': return el.src ? `<div style="text-align:${el.alignment};padding:${el.padding.top}px ${el.padding.right}px ${el.padding.bottom}px ${el.padding.left}px;"><img src="${el.src}" alt="${el.alt}" style="max-width:100%;"></div>` : '';
        case 'button': return `<div style="text-align:${el.alignment};padding:15px;"><a href="${el.url}" style="display:inline-block;background:${el.backgroundColor};color:${el.textColor};padding:${el.padding.top}px ${el.padding.right}px ${el.padding.bottom}px ${el.padding.left}px;border-radius:${el.borderRadius}px;text-decoration:none;font-weight:600;">${el.text}</a></div>`;
        case 'social': return `<div style="text-align:${el.alignment};padding:15px;">${el.platforms.filter(p=>p.enabled).map(p=>`<a href="${p.url}" style="display:inline-block;margin:0 ${el.spacing/2}px;width:${el.iconSize}px;height:${el.iconSize}px;background:#333;border-radius:50%;"></a>`).join('')}</div>`;
        case 'divider': return `<div style="padding:${el.margin.top}px 20px ${el.margin.bottom}px;"><hr style="border:none;border-top:${el.thickness}px ${el.style} ${el.color};width:${el.width}%;margin:0 auto;"></div>`;
        case 'spacer': return `<div style="height:${el.height}px;">&nbsp;</div>`;
        default: return '';
    }
}

function showPreview() {
    document.getElementById('previewModal').classList.add('visible');
    document.getElementById('previewIframe').srcdoc = generateEmailHTML();
}

function exportHTML() {
    const blob = new Blob([generateEmailHTML()], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${EditorState.template.name.replace(/\s+/g, '_')}.html`;
    a.click();
}

// ===================================
// Theme Management
// ===================================

function initTheme() {
    const savedTheme = localStorage.getItem('editorTheme');
    if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
    } else {
        // Check system preference
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    }
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('editorTheme', newTheme);
}

function init() {
    saveState(); renderCanvas(); initDragAndDrop();
    
    // Initialize theme from localStorage or system preference
    initTheme();
    
    document.getElementById('undoBtn').addEventListener('click', undo);
    document.getElementById('redoBtn').addEventListener('click', redo);
    document.getElementById('previewBtn').addEventListener('click', showPreview);
    document.getElementById('exportBtn').addEventListener('click', exportHTML);
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    
    document.querySelectorAll('.viewport-btn').forEach(btn => btn.addEventListener('click', () => {
        document.querySelectorAll('.viewport-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const viewport = btn.dataset.viewport;
        EditorState.viewport = viewport;
        document.getElementById('canvas').dataset.viewport = viewport;
        
        // Update canvas width based on viewport
        const canvas = document.getElementById('canvas');
        if (viewport === 'mobile') {
            canvas.style.maxWidth = '375px';
        } else {
            canvas.style.maxWidth = (EditorState.template.settings.contentWidth + 100) + 'px';
        }
    }));
    
    document.getElementById('templateName').addEventListener('change', e => { EditorState.template.name = e.target.value; saveState(); });
    document.getElementById('emailSubject').addEventListener('change', e => { EditorState.template.subject = e.target.value; saveState(); });
    document.getElementById('emailPreheader').addEventListener('change', e => { EditorState.template.preheader = e.target.value; saveState(); });
    document.getElementById('contentWidth').addEventListener('change', e => { EditorState.template.settings.contentWidth = parseInt(e.target.value) || 600; saveState(); renderCanvas(); });
    
    ['bodyBgColor', 'contentBgColor', 'defaultTextColor', 'defaultLinkColor', 'defaultLinkHoverColor'].forEach(id => {
        const ci = document.getElementById(id), ti = ci.parentElement.querySelector('.color-text');
        ci.addEventListener('input', e => { ti.value = e.target.value; EditorState.template.settings[id] = e.target.value; saveState(); renderCanvas(); });
        ti.addEventListener('change', e => { ci.value = e.target.value; EditorState.template.settings[id] = e.target.value; saveState(); renderCanvas(); });
    });
    
    document.getElementById('defaultLinkUnderline').addEventListener('change', e => { 
        EditorState.template.settings.defaultLinkUnderline = e.target.value; 
        saveState(); renderCanvas(); 
    });
    
    document.getElementById('defaultLinkWeight').addEventListener('change', e => { 
        EditorState.template.settings.defaultLinkWeight = e.target.value; 
        saveState(); renderCanvas(); 
    });
    
    document.getElementById('defaultFont').addEventListener('change', e => { EditorState.template.settings.defaultFont = e.target.value; saveState(); renderCanvas(); });
    document.getElementById('defaultFontSize').addEventListener('change', e => { EditorState.template.settings.defaultFontSize = parseInt(e.target.value) || 16; saveState(); renderCanvas(); });
    
    document.getElementById('canvas').addEventListener('click', e => { if (e.target.id === 'canvas' || e.target.id === 'emailBody' || e.target.closest('.empty-state')) deselectElement(); });
    
    document.querySelectorAll('.context-menu-item').forEach(item => item.addEventListener('click', () => {
        const action = item.dataset.action, id = document.getElementById('contextMenu').dataset.elementId;
        if (action === 'duplicate') duplicateElement(id);
        else if (action === 'moveUp') moveElement(id, 'up');
        else if (action === 'moveDown') moveElement(id, 'down');
        else if (action === 'delete') deleteElement(id);
        hideContextMenu();
    }));
    
    document.addEventListener('click', hideContextMenu);
    
    document.querySelectorAll('.format-btn').forEach(btn => btn.addEventListener('mousedown', e => {
        e.preventDefault();
        const cmd = btn.dataset.command, act = btn.dataset.action;
        if (cmd) { if (cmd === 'createLink') { const url = prompt('Enter URL:'); if (url) document.execCommand(cmd, false, url); } else document.execCommand(cmd, false, null); }
        else if (act === 'mergefield') document.getElementById('mergeFieldModal').classList.add('visible');
    }));
    
    document.getElementById('closeMergeModal').addEventListener('click', () => document.getElementById('mergeFieldModal').classList.remove('visible'));
    document.querySelectorAll('.merge-field-item').forEach(item => item.addEventListener('click', () => { document.execCommand('insertText', false, item.dataset.field); document.getElementById('mergeFieldModal').classList.remove('visible'); }));
    
    document.getElementById('closePreviewModal').addEventListener('click', () => document.getElementById('previewModal').classList.remove('visible'));
    document.querySelectorAll('.preview-viewport-btn').forEach(btn => btn.addEventListener('click', () => {
        document.querySelectorAll('.preview-viewport-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('previewFrame').dataset.viewport = btn.dataset.preview;
    }));
    
    document.querySelectorAll('.modal').forEach(modal => modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('visible'); }));
    
    document.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
        if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
        if ((e.key === 'Delete' || e.key === 'Backspace') && EditorState.selectedElement && !document.activeElement.isContentEditable && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) { e.preventDefault(); deleteElement(EditorState.selectedElement.id); }
        if (e.key === 'Escape') { deselectElement(); hideContextMenu(); document.querySelectorAll('.modal').forEach(m => m.classList.remove('visible')); }
        if ((e.ctrlKey || e.metaKey) && e.key === 'd' && EditorState.selectedElement) { e.preventDefault(); duplicateElement(EditorState.selectedElement.id); }
    });
}

document.addEventListener('DOMContentLoaded', init);
