document.addEventListener('DOMContentLoaded', () => {

    // --- 1. SMOOTH SCROLLING for Nav Links ---
    const navLinks = document.querySelectorAll('.nav-link');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            // Default link behavior (jump) ko roko
            e.preventDefault();
            
            // Link ka 'href' attribute (jaise '#features') haasil karo
            const targetId = link.getAttribute('href');
            const targetSection = document.querySelector(targetId);

            if (targetSection) {
                // Target section tak smoothly scroll karo
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // --- 2. FADE-IN ANIMATION on Scroll ---
    
    // Saare elements jinhe animate karna hai (jinpar 'hidden' class hai)
    const hiddenElements = document.querySelectorAll('.hidden');

    // 'IntersectionObserver' (Jaise hi element screen par dikhe, yeh function chalao)
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                // Element dikh gaya hai, 'show' class add kardo (taaki CSS animation chale)
                entry.target.classList.add('show');
            } 
            // Optional: Agar screen se hat jaaye toh waapas hide kar sakte hain
            // else {
            //     entry.target.classList.remove('show');
            // }
        });
    }, {
        threshold: 0.1 // 10% dikhne par hi animation chala do
    });

    // Har 'hidden' element ko observe (dekhte) raho
    hiddenElements.forEach((el) => observer.observe(el));

});

