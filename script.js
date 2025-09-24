/* DATA */
let images = [
  { id: 1, src: "https://picsum.photos/id/1015/600/400", favorite: false, deleted: false, hidden: false },
  { id: 2, src: "https://picsum.photos/id/1016/600/400", favorite: false, deleted: false, hidden: false },
  { id: 3, src: "https://picsum.photos/id/1025/600/400", favorite: false, deleted: false, hidden: false },
  { id: 4, src: "https://picsum.photos/id/1035/600/400", favorite: false, deleted: false, hidden: false },
  { id: 5, src: "https://picsum.photos/id/1043/600/400", favorite: false, deleted: false, hidden: false },
  { id: 6, src: "https://picsum.photos/id/1050/600/400", favorite: false, deleted: false, hidden: false },
  { id: 7, src: "https://picsum.photos/id/1062/600/400", favorite: false, deleted: false, hidden: false },
  { id: 8, src: "https://picsum.photos/id/1070/600/400", favorite: false, deleted: false, hidden: false },
  { id: 9, src: "https://picsum.photos/id/1080/600/400", favorite: false, deleted: false, hidden: false },
  { id: 10, src: "https://picsum.photos/id/1084/600/400", favorite: false, deleted: false, hidden: false }
];

/* DOM */
const sections = {
  all: document.getElementById('all'),
  favorites: document.getElementById('favorites'),
  albums: document.getElementById('albums'),
  hidden: document.getElementById('hidden'),
  trash: document.getElementById('trash')
};
const searchBar = document.getElementById('searchBar');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const fileInput = document.getElementById('fileInput');
const uploadArea = document.getElementById('uploadArea');
let currentSection = 'all';
let currentIndex = null;
let visibleIndexes = [];
let slideshowInterval = null;
let slideshowActive = false;
let rotation = 0;
let currentFilter = 'none';

/* HELPERS */
function getVisibleIndexes(section = currentSection, searchTerm = '') {
  const term = (searchTerm || '').toLowerCase();
  const arr = [];
  images.forEach((img, idx) => {
    if (term && !img.src.toLowerCase().includes(term)) return;

    if (section === 'all') {
      if (!img.deleted && !img.hidden) arr.push(idx);
    } else if (section === 'favorites') {
      if (!img.deleted && !img.hidden && img.favorite) arr.push(idx);
    } else if (section === 'hidden') {
      if (!img.deleted && img.hidden) arr.push(idx);
    } else if (section === 'trash') {
      if (img.deleted) arr.push(idx);
    }
  });
  return arr;
}

/* RENDER */
function renderGallery(searchTerm = '') {
  Object.values(sections).forEach(sec => sec.innerHTML = '');
  images.forEach((img, idx) => {
    const el = document.createElement('div');
    el.className = 'photo-item';
    const imageEl = document.createElement('img');
    imageEl.src = img.src;
    imageEl.alt = `Photo ${img.id}`;
    el.appendChild(imageEl);

    el.addEventListener('click', () => {
      if (isImageVisibleInSection(idx, currentSection, searchTerm)) openLightbox(idx);
    });

    if (img.deleted) {
      const recBtn = document.createElement('button');
      recBtn.className = 'small-btn';
      recBtn.textContent = 'Recover';
      recBtn.addEventListener('click', (e) => { e.stopPropagation(); recoverImage(img.id); });
      el.appendChild(recBtn);

      const permBtn = document.createElement('button');
      permBtn.className = 'small-btn';
      permBtn.style.right = '10px';
      permBtn.textContent = 'Delete permanently';
      permBtn.addEventListener('click', (e) => { e.stopPropagation(); permanentlyDelete(img.id); });
      el.appendChild(permBtn);

      if (isImageVisibleInSection(idx, 'trash', searchTerm)) sections.trash.appendChild(el);
      return;
    }

    if (img.hidden) {
      if (isImageVisibleInSection(idx, 'hidden', searchTerm)) sections.hidden.appendChild(el);
      return;
    }

    if (img.favorite && isImageVisibleInSection(idx, 'favorites', searchTerm)) {
      const favClone = el.cloneNode(true);
      favClone.addEventListener('click', () => openLightbox(idx));
      sections.favorites.appendChild(favClone);
    }

    if (isImageVisibleInSection(idx, 'all', searchTerm)) sections.all.appendChild(el);
  });
}

function isImageVisibleInSection(idx, section, searchTerm = '') {
  const term = (searchTerm || '').toLowerCase();
  const img = images[idx];
  if (term && !img.src.toLowerCase().includes(term)) return false;
  if (section === 'all') return !img.deleted && !img.hidden;
  if (section === 'favorites') return !img.deleted && !img.hidden && img.favorite;
  if (section === 'hidden') return !img.deleted && img.hidden;
  if (section === 'trash') return img.deleted;
  return false;
}

/* SECTION SWITCH */
function showSection(section) {
  currentSection = section;
  document.querySelectorAll('main section').forEach(s => s.classList.add('hidden'));
  const el = document.getElementById(section);
  if (el) el.classList.remove('hidden');
  renderGallery(searchBar.value.trim());
}

/* LIGHTBOX */
function openLightbox(index) {
  stopSlideshow();
  if (images[index].deleted && currentSection !== 'trash') return;
  currentIndex = index;
  visibleIndexes = getVisibleIndexes(currentSection, searchBar.value.trim());
  if (!visibleIndexes.includes(currentIndex)) visibleIndexes = getVisibleIndexes('all', searchBar.value.trim());
  loadLightbox();
  lightbox.style.display = 'flex';
  lightbox.setAttribute('aria-hidden', 'false');
}

function loadLightbox() {
  if (currentIndex === null || !images[currentIndex]) return;
  const img = images[currentIndex];
  if (img.deleted && currentSection !== 'trash') { closeLightbox(); return; }
  lightboxImg.src = img.src;
  lightboxImg.style.filter = 'none';
  currentFilter = 'none';
  rotation = 0;
  lightboxImg.style.transform = 'rotate(0deg)';
}

function closeLightbox() {
  stopSlideshow();
  lightbox.style.display = 'none';
  lightbox.setAttribute('aria-hidden', 'true');
  currentIndex = null;
}

/* SLIDE NAV */
function changeSlide(dir) {
  if (!visibleIndexes.length) visibleIndexes = getVisibleIndexes(currentSection, searchBar.value.trim());
  if (!visibleIndexes.length) return;
  let pos = visibleIndexes.indexOf(currentIndex);
  if (pos === -1) pos = 0;
  pos = (pos + dir + visibleIndexes.length) % visibleIndexes.length;
  currentIndex = visibleIndexes[pos];
  loadLightbox();
}

/* ACTIONS */
function toggleFavorite() {
  if (currentIndex === null) return;
  images[currentIndex].favorite = !images[currentIndex].favorite;
  renderGallery(searchBar.value.trim());
}

function toggleHidden() {
  if (currentIndex === null) return;
  images[currentIndex].hidden = !images[currentIndex].hidden;
  closeLightbox();
  renderGallery(searchBar.value.trim());
}

function applyFilter(type) {
  if (!lightboxImg) return;
  if (type === 'grayscale') lightboxImg.style.filter = 'grayscale(100%)';
  if (type === 'sepia') lightboxImg.style.filter = 'sepia(100%)';
  if (type === 'brightness') lightboxImg.style.filter = 'brightness(1.35)';
}

function rotateImage() {
  rotation = (rotation + 90) % 360;
  lightboxImg.style.transform = `rotate(${rotation}deg)`;
}

function deleteImage() {
  if (currentIndex === null) return;
  images[currentIndex].deleted = true;
  closeLightbox();
  renderGallery(searchBar.value.trim());
}

function recoverImage(id) {
  const idx = images.findIndex(i => i.id === id);
  if (idx === -1) return;
  images[idx].deleted = false;
  renderGallery(searchBar.value.trim());
}

function permanentlyDelete(id) {
  const idx = images.findIndex(i => i.id === id);
  if (idx === -1) return;
  images.splice(idx, 1);
  renderGallery(searchBar.value.trim());
}

/* SEARCH */
searchBar.addEventListener('input', () => renderGallery(searchBar.value.trim()));

/* DARK MODE */
document.getElementById('darkModeToggle').addEventListener('click', () => {
  document.body.classList.toggle('dark');
});

/* SLIDESHOW */
function startSlideshow() {
  visibleIndexes = getVisibleIndexes(currentSection, searchBar.value.trim());
  if (!visibleIndexes.length) {
    alert('No images to play slideshow for this section / search.');
    return;
  }
  openLightbox(visibleIndexes[0]);
  stopSlideshow();
  slideshowInterval = setInterval(() => changeSlide(1), 2000);
  slideshowActive = true;
}

function stopSlideshow() {
  if (slideshowInterval) clearInterval(slideshowInterval);
  slideshowInterval = null;
  slideshowActive = false;
}

/* UPLOAD */
uploadArea.addEventListener('click', () => fileInput.click());
uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); uploadArea.style.background = 'rgba(255,255,255,0.03)'; });
uploadArea.addEventListener('dragleave', () => { uploadArea.style.background = 'transparent'; });
uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.style.background = 'transparent';
  handleFiles(e.dataTransfer.files);
});
fileInput.addEventListener('change', () => handleFiles(fileInput.files));

function handleFiles(files) {
  for (const file of files) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const newId = images.length ? Math.max(...images.map(i => i.id)) + 1 : 1;
      images.push({ id: newId, src: ev.target.result, favorite:false, deleted:false, hidden:false });
      renderGallery(searchBar.value.trim());
    };
    reader.readAsDataURL(file);
  }
}

/* KEYBOARD NAV */
document.addEventListener('keydown', (e) => {
  if (lightbox.style.display === 'flex') {
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') changeSlide(-1);
    if (e.key === 'ArrowRight') changeSlide(1);
  }
});

/* INIT */
showSection('all');