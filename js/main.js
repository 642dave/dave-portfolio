const pageRenderedAt = Date.now();

document.addEventListener("DOMContentLoaded", () => {
  // Mobile navigation
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".navbar");

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const isExpanded = navToggle.getAttribute("aria-expanded") === "true";
      document.body.classList.toggle("nav-open", !isExpanded);
      navToggle.setAttribute("aria-expanded", String(!isExpanded));
      navToggle.setAttribute(
        "aria-label",
        isExpanded ? "Otevřít navigaci" : "Zavřít navigaci"
      );
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        document.body.classList.remove("nav-open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.setAttribute("aria-label", "Otevřít navigaci");
      });
    });
  }

  // Automatically update the copyright year
  const yearElement = document.getElementById("year");
  if (yearElement) {
    yearElement.textContent = String(new Date().getFullYear());
  }

  // Open artwork images in an accessible lightbox
  document.querySelectorAll(".artwork-image, .review-card-photo").forEach((img) => {
    const openLightbox = () => {
      if (document.querySelector(".lightbox")) return;

      const lightbox = document.createElement("div");
      lightbox.className = "lightbox";
      lightbox.setAttribute("role", "dialog");
      lightbox.setAttribute("aria-modal", "true");
      lightbox.setAttribute("aria-label", img.alt || "Enlarged artwork");

      const enlargedImage = document.createElement("img");
      enlargedImage.src = img.src;
      enlargedImage.alt = img.alt;

      const closeButton = document.createElement("button");
      closeButton.className = "lightbox-close";
      closeButton.type = "button";
      closeButton.innerHTML = "&times;";
      closeButton.setAttribute("aria-label", "Zavřít obrázek");

      lightbox.append(enlargedImage, closeButton);
      document.body.appendChild(lightbox);

      const closeLightbox = () => {
        lightbox.remove();
        document.removeEventListener("keydown", handleKeydown);
        img.focus();
      };

      const handleKeydown = (event) => {
        if (event.key === "Escape") closeLightbox();
      };

      closeButton.addEventListener("click", closeLightbox);
      lightbox.addEventListener("click", (event) => {
        if (event.target === lightbox) closeLightbox();
      });
      document.addEventListener("keydown", handleKeydown);
      closeButton.focus();
    };

    img.addEventListener("click", openLightbox);
    img.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openLightbox();
      }
    });
  });
});

// Review form toggle and submission
document.addEventListener("DOMContentLoaded", () => {
    const toggleButton = document.getElementById("show-review-form");
    const reviewForm = document.getElementById("review-form");

    if (!toggleButton || !reviewForm) return;
            // Preview of the selected review image
    const reviewImageInput = document.getElementById("review-image");
    const reviewPreview = document.getElementById("review-preview");

    let reviewPreviewUrl = null;

    if (reviewImageInput && reviewPreview) {
        reviewImageInput.addEventListener("change", () => {
            reviewPreview.replaceChildren();

            if (reviewPreviewUrl) {
                URL.revokeObjectURL(reviewPreviewUrl);
                reviewPreviewUrl = null;
            }

            const file = reviewImageInput.files[0];

            if (!file) {
                reviewPreview.hidden = true;
                return;
            }

            if (!file.type.startsWith("image/")) {
                reviewImageInput.value = "";
                reviewPreview.hidden = true;
                return;
            }

            reviewPreviewUrl = URL.createObjectURL(file);

            const image = document.createElement("img");
            image.src = reviewPreviewUrl;
            image.alt = "Náhled fotografie k recenzi";

            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.textContent = "Odstranit fotografii";
            removeButton.className = "reference-preview-remove";

            removeButton.addEventListener("click", () => {
                reviewImageInput.value = "";
                reviewPreview.replaceChildren();
                reviewPreview.hidden = true;

                if (reviewPreviewUrl) {
                    URL.revokeObjectURL(reviewPreviewUrl);
                    reviewPreviewUrl = null;
                }
            });

            reviewPreview.appendChild(image);
            reviewPreview.appendChild(removeButton);
            reviewPreview.hidden = false;
        });
    }

    // Open the review form when clicking the navigation link
    const reviewNavLink = document.querySelector(
        '.navbar a[href="#review-form-wrapper"]'
    );

    if (reviewNavLink) {
        reviewNavLink.addEventListener("click", (event) => {
            event.preventDefault();

            if (reviewForm.hidden) {
                toggleButton.click();
            } else {
                document.getElementById("review-form-wrapper").scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }
        });
    }

    toggleButton.addEventListener("click", () => {
        const isHidden = reviewForm.hidden;

        reviewForm.hidden = !isHidden;
        toggleButton.setAttribute("aria-expanded", String(isHidden));
        toggleButton.textContent = isHidden
            ? "Skrýt formulář"
            : "Napsat recenzi";

        if (isHidden) {
            reviewForm.scrollIntoView({
                behavior: "smooth",
                block: "nearest"
            });

            reviewForm.querySelector("input[name='name']").focus({
                preventScroll: true
            });
        }
    });

    const submitButton = reviewForm.querySelector("button[type='submit']");

        // Optimize review photos before submission
        const optimizeReviewImage = async (file) => {
        const imageBitmap = await createImageBitmap(file);

        const maxDimension = 1600;
        const scale = Math.min(
            1,
            maxDimension / Math.max(imageBitmap.width, imageBitmap.height)
        );

        const canvas = document.createElement("canvas");
        canvas.width = Math.round(imageBitmap.width * scale);
        canvas.height = Math.round(imageBitmap.height * scale);

        const context = canvas.getContext("2d");

        if (!context) {
            imageBitmap.close();
            throw new Error("Nepodařilo se připravit fotografii.");
        }

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);

        // Use a white background to preserve transparent images

        context.drawImage(
            imageBitmap,
            0,
            0,
            canvas.width,
            canvas.height
        );

        imageBitmap.close();

        const blob = await new Promise((resolve) => {
            canvas.toBlob(resolve, "image/jpeg", 0.82);
        });

        if (!blob) {
            throw new Error("Fotografii se nepodařilo optimalizovat.");
        }

        // Keep the original file if optimization would increase its size
        if (blob.size >= file.size) {
            return file;
        }

        const fileName = file.name.replace(/\.[^.]+$/, "") + ".jpg";

        return new File([blob], fileName, {
            type: "image/jpeg",
            lastModified: Date.now()
        });
    };

    reviewForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!reviewForm.reportValidity()) return;

        const originalButtonText = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = "Odesílám…";

        try {
            const reviewImage = reviewForm.querySelector("#review-image");
            const formData = new FormData(reviewForm);

            // Optimize the review photo before uploading
            if (reviewImage && reviewImage.files.length > 0) {
                const originalFile = reviewImage.files[0];
                const optimizedFile = await optimizeReviewImage(originalFile);
                const maxSize = 4 * 1024 * 1024;

                if (optimizedFile.size > maxSize) {
                    alert("Fotografie je i po optimalizaci příliš velká. Zkus prosím jiný obrázek.");
                    reviewImage.focus();
                    return;
                }

                formData.set(
                    "review_image",
                    optimizedFile,
                    optimizedFile.name
                );
            }
            
            formData.set("_ts", String(pageRenderedAt));

            const response = await fetch(reviewForm.action, {
                method: "POST",
                body: formData,
                headers: {
                    Accept: "application/json"
                }
            });

            const result = await response.json();

            if (!response.ok || !result.ok) {
                throw new Error(result.error?.message || "Odeslání se nezdařilo.");
            }

            reviewForm.reset();

            let confirmation = reviewForm.querySelector(".review-form-confirmation");

            if (!confirmation) {
                confirmation = document.createElement("p");
                confirmation.className = "review-form-confirmation";
                confirmation.setAttribute("role", "status");
                reviewForm.appendChild(confirmation);
            }

            confirmation.textContent =
                "Děkuji za recenzi! Po kontrole rozhodnu o jejím zveřejnění.";

        } catch (error) {
            alert(
                "Recenzi se nepodařilo odeslat. Zkontroluj připojení a zkus to znovu. " +
                "Podrobnost: " + error.message
            );
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = originalButtonText;
        }
    });
});

// Commission inquiry form submission
document.addEventListener("DOMContentLoaded", () => {
    const inquiryForm = document.querySelector("#inquiry form");

    if (!inquiryForm) return;

    // Show a preview of the selected reference image
    const referenceImageInput = document.getElementById("reference-image");
    const referencePreview = document.getElementById("reference-preview");

    let previewObjectUrl = null;

    if (referenceImageInput && referencePreview) {
        referenceImageInput.addEventListener("change", () => {
            referencePreview.replaceChildren();

            if (previewObjectUrl) {
                URL.revokeObjectURL(previewObjectUrl);
                previewObjectUrl = null;
            }

            const file = referenceImageInput.files[0];

            if (!file) {
                referencePreview.hidden = true;
                return;
            }

            if (!file.type.startsWith("image/")) {
                referencePreview.hidden = true;
                return;
            }

            previewObjectUrl = URL.createObjectURL(file);

            const image = document.createElement("img");
            image.src = previewObjectUrl;
            image.alt = "Náhled vybrané fotografie";

            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.textContent = "Odstranit fotografii";
            removeButton.className = "reference-preview-remove";

            removeButton.addEventListener("click", () => {
                referenceImageInput.value = "";
                referencePreview.replaceChildren();
                referencePreview.hidden = true;

            if (previewObjectUrl) {
                URL.revokeObjectURL(previewObjectUrl);
                previewObjectUrl = null;
            }
        });

            referencePreview.appendChild(image);
            referencePreview.appendChild(removeButton);
            referencePreview.hidden = false;
            });
        }
   
    const submitButton = inquiryForm.querySelector("button[type='submit']");

        // Optimize reference photos for commission inquiries
    const optimizeReferenceImage = async (file) => {
        const maxSize = 4 * 1024 * 1024;
        const targetSize = 3.8 * 1024 * 1024;

        // Keep images under 4 MB unchanged
        if (file.size <= maxSize) {
            return file;
        }

        const imageBitmap = await createImageBitmap(file);

        const maxDimension = 2400;
        let scale = Math.min(
            1,
            maxDimension / Math.max(imageBitmap.width, imageBitmap.height)
        );

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
            imageBitmap.close();
            throw new Error("Nepodařilo se připravit fotografii.");
        }

        context.fillStyle = "#ffffff";

        const createJpeg = (quality) => new Promise((resolve) => {
            canvas.toBlob(resolve, "image/jpeg", quality);
        });

        let blob = null;

        while (true) {
            canvas.width = Math.round(imageBitmap.width * scale);
            canvas.height = Math.round(imageBitmap.height * scale);

            context.fillStyle = "#ffffff";
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(
                imageBitmap,
                0,
                0,
                canvas.width,
                canvas.height
            );

            for (let quality = 0.92; quality >= 0.70; quality -= 0.04) {
                blob = await createJpeg(quality);

                if (!blob) {
                    imageBitmap.close();
                    throw new Error("Fotografii se nepodařilo optimalizovat.");
                }

                if (blob.size <= targetSize) {
                    break;
                }
            }

            if (blob && blob.size <= targetSize) {
                break;
            }

            if (scale <= 0.6) {
                imageBitmap.close();
                throw new Error("Fotografii se nepodařilo zmenšit pod 4 MB.");
            }

            scale *= 0.9;
        }

        imageBitmap.close();

        const fileName = file.name.replace(/\.[^.]+$/, "") + ".jpg";

        return new File([blob], fileName, {
            type: "image/jpeg",
            lastModified: Date.now()
        });
    };

    const confirmation = document.createElement("div");
    confirmation.className = "inquiry-form-confirmation";
    confirmation.setAttribute("role", "status");
    confirmation.setAttribute("aria-live", "polite");
    confirmation.hidden = true;

    inquiryForm.insertAdjacentElement("afterend", confirmation);

    inquiryForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const originalButtonText = submitButton.textContent;

        submitButton.disabled = true;
        submitButton.textContent = "Odesílám…";
        confirmation.hidden = true;

        try {
            const formData = new FormData(inquiryForm);

                        const referenceImage = inquiryForm.querySelector("#reference-image");

            if (referenceImage && referenceImage.files.length > 0) {
                const originalFile = referenceImage.files[0];
                const optimizedFile = await optimizeReferenceImage(originalFile);
                const maxSize = 4 * 1024 * 1024;

                if (optimizedFile.size > maxSize) {
                    confirmation.className = "inquiry-form-confirmation error";
                    confirmation.textContent =
                        "Fotografii se nepodařilo zmenšit na požadovanou velikost. Zkus prosím jiný obrázek.";
                    confirmation.hidden = false;
                    referenceImage.focus();
                    return;
                }

                formData.set(
                    "reference_image",
                    optimizedFile,
                    optimizedFile.name
                );
            }

            const response = await fetch(inquiryForm.action, {
                method: "POST",
                body: formData,
                headers: {
                    Accept: "application/json"
                }
            });

            const result = await response.json();

            if (!response.ok || !result.ok) {
                throw new Error(
                    result.error?.message || "Odeslání se nezdařilo."
                );
            }

            inquiryForm.reset();
            inquiryForm.hidden = true;

            confirmation.className = "inquiry-form-confirmation success";
            confirmation.textContent =
                "Poptávka byla úspěšně odeslána. Děkuji za tvůj zájem. Ozvu se ti co nejdříve.";
            confirmation.hidden = false;

            if (typeof gtag === "function") {
                gtag("event", "conversion", {
                    send_to: "AW-18593935331/AeKDCMmXjcAdEOPfo6JF"
                });
            }

        } catch (error) {
            confirmation.className = "inquiry-form-confirmation error";
            confirmation.textContent =
                "Poptávku se nepodařilo odeslat. Zkontroluj připojení a zkus to znovu.";
            confirmation.hidden = false;

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = originalButtonText;
        }
    });
});

