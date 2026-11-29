function showNotification(type, title, message, errorCode = null, detailInfo = null) {
    let container = document.getElementById('notification-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'notification-container';
        container.className = 'fixed top-6 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-3 w-full max-w-md pointer-events-none px-4';
        document.body.appendChild(container);
    }

    const config = {
        success: { icon: 'fa-check', color: 'bg-green-500', text: 'text-green-600', bg: 'bg-green-50' },
        error: { icon: 'fa-xmark', color: 'bg-red-500', text: 'text-red-600', bg: 'bg-red-50' },
        warning: { icon: 'fa-exclamation', color: 'bg-yellow-500', text: 'text-yellow-600', bg: 'bg-yellow-50' },
        info: { icon: 'fa-info', color: 'bg-blue-500', text: 'text-blue-600', bg: 'bg-blue-50' }
    };
    const style = config[type] || config.info;
    const uniqueId = 'notif-' + Date.now();

    const toast = document.createElement('div');
    toast.id = uniqueId;
    toast.className = 'notification-toast pointer-events-auto bg-white border border-gray-200 rounded-sm shadow-lg flex overflow-hidden relative';

    let htmlContent = `
        <div class="w-1.5 ${style.color} flex-shrink-0"></div>
        
        <div class="p-4 flex-1 flex flex-col">
            <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3">
                    <!-- Ikon -->
                    <div class="w-8 h-8 rounded-full ${style.bg} ${style.text} flex items-center justify-center flex-shrink-0">
                        <i class="fa-solid ${style.icon} text-sm"></i>
                    </div>
                    <!-- Teks -->
                    <div>
                        <div class="flex items-center gap-2">
                            <h4 class="text-sm font-bold text-gray-900 leading-tight">${title}</h4>
                            ${errorCode ? `<span class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-sm bg-gray-100 text-gray-500 border border-gray-200">${errorCode}</span>` : ''}
                        </div>
                        <p class="text-xs text-gray-600 mt-1 leading-snug">${message}</p>
                    </div>
                </div>
                
                <!-- Tombol Close -->
                <button onclick="dismissNotification('${uniqueId}')" class="text-gray-400 hover:text-gray-700 transition-colors p-1 -mr-2 -mt-1">
                    <i class="fa-solid fa-xmark text-sm"></i>
                </button>
            </div>
            ${detailInfo ? `
    <!-- Detail Information (Collapsible) -->
    <div class="mt-3 pt-3 border-t border-gray-100">
        <button onclick="toggleDetail('${uniqueId}')" class="text-[11px] font-medium text-gray-500 hover:text-gray-800 flex items-center gap-1 transition-colors group">
            <i class="fa-solid fa-chevron-down text-[9px] transition-transform duration-200 detail-icon"></i>
            Lihat Detail Informasi
        </button>
        <div class="notification-detail hidden mt-2">
            <!-- TAMBAHKAN max-h-32 overflow-y-auto DI SINI -->
            <div class="bg-gray-50 border border-gray-200 p-2.5 rounded-sm text-[11px] font-mono text-gray-600 break-words max-h-32 overflow-y-auto leading-relaxed">
                ${Array.isArray(detailInfo)
                ? detailInfo.map(item => String(item).trim()).join('<br>')
                : String(detailInfo).split(',').map(item => item.trim()).join('<br>')}
            </div>
        </div>
    </div>
` : ''}
            
            <!-- Loading Progress Bar (Auto hide timer) -->
            <div class="absolute bottom-0 left-0 h-[2px] bg-gray-100 w-full">
                <div class="h-full ${style.color} notification-progress" style="width: 100%;"></div>
            </div>
        </div>
    `;

    toast.innerHTML = htmlContent;
    container.appendChild(toast);


    requestAnimationFrame(() => {
        toast.classList.add('show');
    });


    const progressBar = toast.querySelector('.notification-progress');
    let timeLeft = 5000;
    const timer = setInterval(() => {
        timeLeft -= 10;
        progressBar.style.width = `${(timeLeft / 5000) * 100}%`;

        if (timeLeft <= 0) {
            clearInterval(timer);
            dismissNotification(uniqueId);
        }
    }, 10);


    toast.addEventListener('mouseenter', () => {
        clearInterval(timer);
        progressBar.style.opacity = '0';
    });
}


function dismissNotification(id) {
    const toast = document.getElementById(id);
    if (toast) {
        toast.classList.remove('show');
        toast.classList.add('hide');

        setTimeout(() => {
            toast.remove();
        }, 500);
    }
}


function toggleDetail(id) {
    const toast = document.getElementById(id);
    const detailDiv = toast.querySelector('.notification-detail');
    const icon = toast.querySelector('.detail-icon');

    if (detailDiv.classList.contains('hidden')) {
        detailDiv.classList.remove('hidden');
        icon.style.transform = 'rotate(180deg)';
    } else {
        detailDiv.classList.add('hidden');
        icon.style.transform = 'rotate(0deg)';
    }
}