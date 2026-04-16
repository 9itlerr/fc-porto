const containers = document.querySelectorAll('.image-container');

containers.forEach(container => {
    container.addEventListener('mousemove', () => {
        // Just a tiny glitch jitter, won't move the image position
        const x = (Math.random() - 0.5) * 2;
        const y = (Math.random() - 0.5) * 2;
        container.style.left = `${x}px`;
        container.style.top = `${y}px`;
    });

    container.addEventListener('mouseleave', () => {
        container.style.left = `0px`;
        container.style.top = `0px`;
    });
});