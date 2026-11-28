function showConfirm(type, title, body, buttonType = 'yes_no_btn') {
    return new Promise((resolve) => {
        // 1. Konfigurasi Tipe
        const config = {
            danger: { icon: 'fa-triangle-exclamation', borderColor: 'border-l-red-500', iconColor: 'text-red-500', btnYes: 'bg-red-600 hover:bg-red-700' },
            warning: { icon: 'fa-circle-exclamation', borderColor: 'border-l-yellow-500', iconColor: 'text-yellow-500', btnYes: 'bg-yellow-600 hover:bg-yellow-700' },
            information: { icon: 'fa-circle-info', borderColor: 'border-l-primary', iconColor: 'text-primary', btnYes: 'bg-primary hover:bg-primary/90' }
        };
        const style = config[type] || config.information;

        // 2. Buat Struktur HTML
        const backdrop = document.createElement('div');
        backdrop.className = 'confirm-modal-backdrop fixed inset-0 bg-black/40 z-[9999] flex items-center justify-center p-4 opacity-0';

        let buttonsHtml = '';
        if (buttonType === 'yes_no_btn') {
            buttonsHtml = `
                <button data-action="no" class="px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors">Batal</button>
                <button data-action="yes" class="px-3 py-1.5 text-xs font-medium text-white rounded-sm transition-colors ${style.btnYes}">Ya, Lanjutkan</button>
            `;
        } else if (buttonType === 'no_btn') {
            buttonsHtml = `
                <button data-action="no" class="px-3 py-1.5 text-xs font-medium text-gray-600 border border-border bg-white rounded-sm hover:bg-gray-50 transition-colors">Tutup</button>
            `;
        } else if (buttonType === 'yes_btn') {
            buttonsHtml = `
                <button data-action="yes" class="px-3 py-1.5 text-xs font-medium text-white rounded-sm transition-colors ${style.btnYes}">Ya, Lanjutkan</button>
            `;
        }

        // Struktur baru: Header kiri, body kiri, footer kanan
        backdrop.innerHTML = `
            <div class="confirm-modal-content bg-white shadow-xl w-full max-w-sm border border-border border-l-4 ${style.borderColor} rounded-r-md rounded-l-sm flex flex-col">
                
                <!-- Header -->
                <div class="px-5 pt-5 pb-2 flex items-start gap-2.5">
                    <i class="fa-solid ${style.icon} ${style.iconColor} text-sm mt-0.5"></i>
                    <h3 class="text-sm font-bold text-primary leading-tight">${title}</h3>
                </div>
                
                <!-- Body -->
                <div class="px-5 pb-5">
                    <p class="text-xs text-gray-600 leading-relaxed">${body}</p>
                </div>
                
                <!-- Footer Actions (Rata Kanan) -->
                <div class="px-5 py-3 bg-gray-50/50 border-t border-border flex justify-end items-center gap-3">
                    ${buttonsHtml}
                </div>
            </div>
        `;

        document.body.appendChild(backdrop);

        // 3. Trigger Animasi Masuk
        requestAnimationFrame(() => {
            backdrop.classList.remove('opacity-0');
            backdrop.classList.add('active');
        });

        // 4. Handler Tombol
        const close = (result) => {
            backdrop.classList.remove('active');
            backdrop.classList.add('opacity-0');
            setTimeout(() => {
                backdrop.remove();
                resolve(result);
            }, 200);
        };

        backdrop.querySelector('[data-action="yes"]')?.addEventListener('click', () => close(true));
        backdrop.querySelector('[data-action="no"]')?.addEventListener('click', () => close(false));

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) close(false);
        });
    });
}