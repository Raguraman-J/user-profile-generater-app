/**
 * User Profile Card Generator - Frontend Script
 * Handles form validation, asynchronous backend API communication,
 * state changes (empty, loading, success), dynamic DOM injection,
 * image file upload support, and loading/rendering profile cards stored in MongoDB.
 */

// ---------------------------------------------------------------
// Image Tab Switching (global — called from inline onclick in HTML)
// ---------------------------------------------------------------
function switchImageTab(mode) {
    const uploadMode = document.getElementById('uploadMode');
    const urlMode = document.getElementById('urlMode');
    const tabUpload = document.getElementById('tabUpload');
    const tabUrl = document.getElementById('tabUrl');

    if (mode === 'upload') {
        uploadMode.classList.remove('hidden');
        urlMode.classList.add('hidden');
        tabUpload.classList.add('active');
        tabUrl.classList.remove('active');
    } else {
        urlMode.classList.remove('hidden');
        uploadMode.classList.add('hidden');
        tabUrl.classList.add('active');
        tabUpload.classList.remove('active');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------
    // DOM Elements
    // -------------------------------------------------------------
    const profileForm = document.getElementById('profileForm');
    const nameInput = document.getElementById('name');
    const roleInput = document.getElementById('role');
    const locationInput = document.getElementById('location');
    const imageUrlInput = document.getElementById('imageUrl');
    const imageFileInput = document.getElementById('imageFile');
    const fileUploadArea = document.getElementById('fileUploadArea');
    const fileLabel = document.getElementById('fileLabel');
    const imagePreview = document.getElementById('imagePreview');
    const bioInput = document.getElementById('bio');
    const charCountSpan = document.getElementById('charCount');

    // Error spans
    const nameError = document.getElementById('nameError');
    const roleError = document.getElementById('roleError');
    const locationError = document.getElementById('locationError');
    const imageUrlError = document.getElementById('imageUrlError');
    const bioError = document.getElementById('bioError');

    // State Containers
    const emptyState = document.getElementById('emptyState');
    const skeletonState = document.getElementById('skeletonState');
    const cardState = document.getElementById('cardState');
    const formAlert = document.getElementById('formAlert');
    const alertMessage = document.getElementById('alertMessage');

    // Card Elements
    const cardName = document.getElementById('cardName');
    const cardRole = document.getElementById('cardRole');
    const cardLocation = document.getElementById('cardLocation');
    const cardAvatar = document.getElementById('cardAvatar');
    const cardBio = document.getElementById('cardBio');

    // Buttons
    const submitBtn = document.getElementById('submitBtn');
    const shareCardBtn = document.getElementById('shareCardBtn');
    const toast = document.getElementById('toast');

    // Gallery
    const galleryContainer = document.getElementById('galleryContainer');
    const galleryEmptyState = document.getElementById('galleryEmptyState');

    // API Endpoints
    const API_URL = 'http://127.0.0.1:5000/api/profile';
    const GET_PROFILES_URL = 'http://127.0.0.1:5000/api/profiles';
    const UPLOAD_URL = 'http://127.0.0.1:5000/api/upload';

    // Internal state tracking
    let uploadedImageUrl = null;       // Stores URL returned after file upload
    let currentImageMode = 'upload';  // 'upload' | 'url'

    // -------------------------------------------------------------
    // Initial Page Load: Load MongoDB Gallery
    // -------------------------------------------------------------
    loadGallery();

    // -------------------------------------------------------------
    // Character Counter
    // -------------------------------------------------------------
    bioInput.addEventListener('input', () => {
        const count = bioInput.value.length;
        charCountSpan.textContent = count;
        charCountSpan.style.color = count > 180
            ? 'var(--error-color)'
            : count > 150 ? '#ffb300' : 'var(--text-muted)';
    });

    // -------------------------------------------------------------
    // File Upload: click, change, drag & drop
    // -------------------------------------------------------------
    imageFileInput.addEventListener('change', () => {
        if (imageFileInput.files && imageFileInput.files[0]) {
            handleFileSelected(imageFileInput.files[0]);
        }
    });

    // Drag-and-drop events on the upload area label
    fileUploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        fileUploadArea.classList.add('drag-over');
    });

    fileUploadArea.addEventListener('dragleave', () => {
        fileUploadArea.classList.remove('drag-over');
    });

    fileUploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        fileUploadArea.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file) handleFileSelected(file);
    });

    function handleFileSelected(file) {
        const allowedTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
        const maxSizeMB = 5;

        if (!allowedTypes.includes(file.type)) {
            showImageError('Invalid file type. Please upload PNG, JPG, GIF or WebP.');
            return;
        }
        if (file.size > maxSizeMB * 1024 * 1024) {
            showImageError(`File is too large. Maximum size is ${maxSizeMB} MB.`);
            return;
        }

        // Show local preview immediately using FileReader (no upload yet)
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result;
            imagePreview.classList.remove('hidden');
            fileUploadArea.classList.add('has-image');
            fileLabel.textContent = `✓ ${file.name}`;
        };
        reader.readAsDataURL(file);

        // Store file reference for upload on submit
        uploadedImageUrl = null;  // Reset previous upload URL
        imageUrlError.textContent = '';
        imageUrlError.closest('.input-group')?.classList.remove('invalid');
    }

    function showImageError(msg) {
        imageUrlError.textContent = msg;
        imageUrlError.closest('.input-group')?.classList.add('invalid');
        uploadedImageUrl = null;
    }

    // Detect active mode based on which tab is active
    function getActiveMode() {
        return document.getElementById('tabUpload').classList.contains('active')
            ? 'upload' : 'url';
    }

    // -------------------------------------------------------------
    // Client-side Validation
    // -------------------------------------------------------------
    function clearErrors() {
        formAlert.classList.add('hidden');
        document.querySelectorAll('.input-group').forEach(g => g.classList.remove('invalid'));
        [nameError, roleError, locationError, imageUrlError, bioError]
            .forEach(e => { e.textContent = ''; });
    }

    function showError(inputEl, errorEl, msg) {
        inputEl.closest('.input-group').classList.add('invalid');
        errorEl.textContent = msg;
    }

    function isValidHttpUrl(str) {
        try { const u = new URL(str); return u.protocol === 'http:' || u.protocol === 'https:'; }
        catch { return false; }
    }

    function validateClientForm() {
        clearErrors();
        let ok = true;

        const nameVal = nameInput.value.trim();
        if (!nameVal) { showError(nameInput, nameError, 'Name is required.'); ok = false; }
        else if (nameVal.length < 2) { showError(nameInput, nameError, 'Name must be at least 2 characters.'); ok = false; }
        else if (nameVal.length > 50) { showError(nameInput, nameError, 'Name cannot exceed 50 characters.'); ok = false; }

        const roleVal = roleInput.value.trim();
        if (!roleVal) { showError(roleInput, roleError, 'Role / Title is required.'); ok = false; }
        else if (roleVal.length < 2) { showError(roleInput, roleError, 'Role must be at least 2 characters.'); ok = false; }
        else if (roleVal.length > 50) { showError(roleInput, roleError, 'Role cannot exceed 50 characters.'); ok = false; }

        const locVal = locationInput.value.trim();
        if (!locVal) { showError(locationInput, locationError, 'Location is required.'); ok = false; }
        else if (locVal.length < 2) { showError(locationInput, locationError, 'Location must be at least 2 characters.'); ok = false; }
        else if (locVal.length > 50) { showError(locationInput, locationError, 'Location cannot exceed 50 characters.'); ok = false; }

        // Image validation depends on mode
        const mode = getActiveMode();
        if (mode === 'url') {
            const urlVal = imageUrlInput.value.trim();
            if (!urlVal) {
                showError(imageUrlInput, imageUrlError, 'Image URL is required.');
                ok = false;
            } else if (!isValidHttpUrl(urlVal)) {
                showError(imageUrlInput, imageUrlError, 'Please enter a valid HTTP/HTTPS URL.');
                ok = false;
            }
        } else {
            // Upload mode — check a file was actually selected
            if (!imageFileInput.files || imageFileInput.files.length === 0) {
                imageUrlError.textContent = 'Please select an image file to upload.';
                imageUrlError.closest('.input-group')?.classList.add('invalid');
                ok = false;
            }
        }

        const bioVal = bioInput.value.trim();
        if (!bioVal) { showError(bioInput, bioError, 'Bio is required.'); ok = false; }
        else if (bioVal.length < 5) { showError(bioInput, bioError, 'Bio must be at least 5 characters.'); ok = false; }
        else if (bioVal.length > 200) { showError(bioInput, bioError, 'Bio cannot exceed 200 characters.'); ok = false; }

        if (!ok) {
            formAlert.classList.remove('hidden');
            alertMessage.textContent = 'Please fix the highlighted errors.';
        }
        return ok;
    }

    // -------------------------------------------------------------
    // Form Submission
    // -------------------------------------------------------------
    profileForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!validateClientForm()) return;

        setLoadingState(true);

        try {
            let finalImageUrl = '';
            const mode = getActiveMode();

            if (mode === 'upload') {
                // Step 1: Upload the image file first
                const uploadData = new FormData();
                uploadData.append('image', imageFileInput.files[0]);

                const uploadRes = await fetch(UPLOAD_URL, {
                    method: 'POST',
                    body: uploadData
                });
                const uploadResult = await uploadRes.json();

                if (!uploadRes.ok || uploadResult.status !== 'success') {
                    throw new Error(uploadResult.message || 'Image upload failed.');
                }
                finalImageUrl = uploadResult.image_url;
            } else {
                finalImageUrl = imageUrlInput.value.trim();
            }

            // Step 2: POST profile data to backend
            const formData = {
                name: nameInput.value.trim(),
                role: roleInput.value.trim(),
                location: locationInput.value.trim(),
                image_url: finalImageUrl,
                bio: bioInput.value.trim()
            };

            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            const result = await response.json();

            if (response.ok && result.status === 'success') {
                updateProfileCard(result.data);
                showSuccessState();

                // Reset form
                profileForm.reset();
                charCountSpan.textContent = '0';
                charCountSpan.style.color = 'var(--text-muted)';
                // Reset file upload zone
                imagePreview.src = '';
                imagePreview.classList.add('hidden');
                fileUploadArea.classList.remove('has-image');
                fileLabel.textContent = 'Click or drag & drop your photo here';
                uploadedImageUrl = null;

                await loadGallery();
            } else {
                handleServerErrors(result.errors || {});
                showErrorState();
            }
        } catch (error) {
            console.error('Submit Error:', error);
            formAlert.classList.remove('hidden');
            alertMessage.textContent = error.message || 'Unable to connect to the backend server. Make sure Flask is running.';
            showErrorState();
        } finally {
            setLoadingState(false);
        }
    });

    // -------------------------------------------------------------
    // Gallery
    // -------------------------------------------------------------
    async function loadGallery() {
        try {
            const response = await fetch(GET_PROFILES_URL);
            if (!response.ok) throw new Error('Failed to load from DB');
            const result = await response.json();

            if (result.status === 'success' && result.data && result.data.length > 0) {
                galleryEmptyState.classList.add('hidden');
                galleryContainer.innerHTML = '';
                galleryContainer.appendChild(galleryEmptyState);
                result.data.forEach(p => {
                    galleryContainer.insertAdjacentHTML('beforeend', createGalleryCardHtml(p));
                });
            } else {
                showGalleryEmptyState();
            }
        } catch (err) {
            console.error('Gallery Error:', err);
            showGalleryEmptyState('Database connection unavailable. Local gallery cannot be loaded.');
        }
    }

    function showGalleryEmptyState(msg) {
        galleryEmptyState.classList.remove('hidden');
        galleryEmptyState.querySelector('p').textContent =
            msg || 'No profile cards saved in MongoDB yet. Create one above!';
        galleryContainer.querySelectorAll('.gallery-card').forEach(c => c.remove());
    }

    function escapeHtml(str) {
        if (!str) return '';
        return str
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    }

    function createGalleryCardHtml(p) {
        const n = escapeHtml(p.name), r = escapeHtml(p.role),
              l = escapeHtml(p.location), b = escapeHtml(p.bio),
              img = escapeHtml(p.image_url);
        return `
        <div class="gallery-card" data-id="${p._id}">
            <div class="avatar-container">
                <div class="avatar-glow"></div>
                <img src="${img}" alt="${n}" onerror="this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'">
            </div>
            <h3 class="card-name">${n}</h3>
            <p class="card-role">${r}</p>
            <div class="card-location">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="location-icon"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>${l}</span>
            </div>
            <p class="card-bio">${b}</p>
            <div class="card-socials">
                <a href="#" class="social-link" title="GitHub" onclick="event.preventDefault()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
                </a>
                <a href="#" class="social-link" title="LinkedIn" onclick="event.preventDefault()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
                </a>
                <a href="#" class="social-link" title="Portfolio" onclick="event.preventDefault()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
                </a>
            </div>
        </div>`;
    }

    // -------------------------------------------------------------
    // UI State Controls
    // -------------------------------------------------------------
    function setLoadingState(loading) {
        submitBtn.disabled = loading;
        submitBtn.querySelector('.btn-text').classList.toggle('hidden', loading);
        submitBtn.querySelector('.btn-spinner').classList.toggle('hidden', !loading);

        if (loading) {
            emptyState.classList.add('hidden');
            cardState.classList.add('hidden');
            skeletonState.classList.remove('hidden');
        }
        [nameInput, roleInput, locationInput, imageUrlInput, bioInput]
            .forEach(el => { el.disabled = loading; });
    }

    function showSuccessState() {
        skeletonState.classList.add('hidden');
        cardState.classList.remove('hidden');
    }

    function showErrorState() {
        skeletonState.classList.add('hidden');
        if (cardState.classList.contains('hidden')) {
            emptyState.classList.remove('hidden');
        }
    }

    function handleServerErrors(errors) {
        clearErrors();
        formAlert.classList.remove('hidden');
        alertMessage.textContent = 'Server validation failed. Check errors below.';
        if (errors.name) showError(nameInput, nameError, errors.name);
        if (errors.role) showError(roleInput, roleError, errors.role);
        if (errors.location) showError(locationInput, locationError, errors.location);
        if (errors.image_url) { imageUrlError.textContent = errors.image_url; imageUrlError.closest('.input-group')?.classList.add('invalid'); }
        if (errors.bio) showError(bioInput, bioError, errors.bio);
    }

    function updateProfileCard(data) {
        cardName.textContent = data.name;
        cardRole.textContent = data.role;
        cardLocation.textContent = data.location;
        cardBio.textContent = data.bio;
        cardAvatar.src = data.image_url;
        cardAvatar.alt = `${data.name}'s Profile Image`;
    }

    // -------------------------------------------------------------
    // Share Button
    // -------------------------------------------------------------
    shareCardBtn.addEventListener('click', () => {
        const username = cardName.textContent.trim().toLowerCase().replace(/\s+/g, '-') || 'profile';
        const shareLink = `https://cardify.io/p/${username}`;

        navigator.clipboard.writeText(shareLink).then(() => {
            toast.classList.remove('hidden');
            setTimeout(() => toast.classList.add('hidden'), 3000);
        }).catch(() => alert(`Link generated: ${shareLink}`));
    });
});
