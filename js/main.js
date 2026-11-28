import {
    deleteData,
    getData,
    patchData,
    postData,
} from "./api.js";

let feedbacks = [];
let editingId = null;

const list = document.querySelector(".list");
const count = document.querySelector(".list-head__count");
const feedbackTemplate = document.querySelector("#feedback-template");
const replyTemplate = document.querySelector("#reply-template");
const feedbackForm = document.querySelector(".feedback-form");
const modal = document.querySelector("#modal");
const openModalButton = document.querySelector("#open-modal");
const modalTitle = document.querySelector(".feedback-form__title");
const modalText = document.querySelector(".feedback-form__text");
const submitButton = document.querySelector("#feedback-button");
const openModal = (feedback = null) => {
    const elements = feedbackForm.elements;
    if (feedback) {
        editingId = feedback.id;
        modalTitle.textContent = "Fikrni tahrirlash";
        modalText.textContent = "O'zgartirishlarni kiriting va saqlang.";
        submitButton.textContent = "Saqlash";
        elements["feedback-username"].value = feedback.username;
        elements["feedback-body"].value = feedback.body;
    } else {
        editingId = null;
        modalTitle.textContent = "Yangi fikr qoldirish";
        modalText.textContent = "Fikringiz biz uchun muhim - bemalol yozing.";
        submitButton.textContent = "Yuborish";
        feedbackForm.reset();
    }
    modal.classList.add("modal--open");
    document.body.style.overflow = "hidden";
    elements["feedback-username"].focus();
};

const closeModal = () => {
    modal.classList.remove("modal--open");
    document.body.style.overflow = "";
    editingId = null;
};
openModalButton.addEventListener("click", () => openModal());
modal.addEventListener("click", (evt) => {
    if (evt.target.closest("[data-close]")) {
        closeModal();
    }
});
document.addEventListener("keydown", (evt) => {
    if (evt.key === "Escape") {
        closeModal();
    }
});
const likedFeedbacks = JSON.parse(localStorage.getItem("likedFeedbacks")) || [];
const likedReplies = JSON.parse(localStorage.getItem("likedReplies")) || [];
const saveLikes = () => {
    localStorage.setItem("likedFeedbacks", JSON.stringify(likedFeedbacks));
    localStorage.setItem("likedReplies", JSON.stringify(likedReplies));
};
const toggleInArray = (array, value) => {
    const index = array.indexOf(value);
    if (index === -1) {
        array.push(value);
        return true;
    }
    array.splice(index, 1);
    return false;
};
const createReplyItem = (feedbackId, reply) => {
    const {
        repliesId,
        username,
        body,
        time,
        isliked
    } = reply;
    const replyItem = replyTemplate.content.cloneNode(true);
    const replyKey = `${feedbackId}:${repliesId}`;
    replyItem.querySelector(".avatar").textContent = username[0].toUpperCase();
    replyItem.querySelector(".reply__user").textContent = `@${username}`;
    replyItem.querySelector(".reply__time").textContent = time;
    replyItem.querySelector(".reply__body").textContent = body;
    const likeButton = replyItem.querySelector(".reply__like");
    likeButton.querySelector(".like-btn__count").textContent = isliked || 0;
    likeButton.classList.toggle("like-btn--active", likedReplies.includes(replyKey));
    likeButton.dataset.id = feedbackId;
    likeButton.dataset.replyId = repliesId;
    const deleteButton = replyItem.querySelector(".reply__delete");
    deleteButton.dataset.id = feedbackId;
    deleteButton.dataset.replyId = repliesId;
    return replyItem;
};
const showFeedbacks = (feedbacksList) => {
    list.innerHTML = "";
    count.textContent = feedbacksList.length;
    if (!feedbacksList.length) {
        list.innerHTML = '<li class="empty">Hozircha fikrlar yo\'q 💭</li>';
        return;
    }
    feedbacksList.forEach((feedback) => {
        const {
            id,
            username,
            body,
            time,
            isliked,
            replies = []
        } = feedback;
        const templateItem = feedbackTemplate.content.cloneNode(true);
        templateItem.querySelector(".avatar").textContent = username[0].toUpperCase();
        templateItem.querySelector(".item__user").textContent = `@${username}`
        templateItem.querySelector(".item__time").textContent = time;
        templateItem.querySelector(".item__body").textContent = body;
        const likeButton = templateItem.querySelector(".item__like");
        likeButton.
        querySelector(".like-btn__count").textContent = isliked || 0;
        likeButton.classList.toggle("like-btn--active", likedFeedbacks.includes(id));
        likeButton.dataset.id = id;
        templateItem.querySelector(".item__edit").dataset.id = id;
        templateItem.querySelector(".item__delete").dataset.id = id;
        templateItem.querySelector(".reply-form").dataset.id = id;

        const repliesList = templateItem.querySelector(".replies");
        replies.forEach((reply) => {
            repliesList.append(createReplyItem(id, reply));
        });
        list.append(templateItem);
    });
};
const renderFeedbacks = async function () {
    list.innerHTML = '<li class="list__loader"><span class="loader"></span></li>';
    feedbacks = (await getData("feedbacks")) || [];
    showFeedbacks(feedbacks);
};
const findFeedback = (id) => feedbacks.find((element) => element.id == id);

list.addEventListener("click", async (evt) => {
    const button = evt.target.closest("button");
    if (!button) return;
    const {
        id,
        replyId
    } = button.dataset;
    const feedback = findFeedback(id);
    if (!feedback) return;
    if (button.matches(".item__like")) {
        const isLiked = toggleInArray(likedFeedbacks, feedback.id);
        const currentLikes = Number(feedback.isliked) || 0;
        feedback.isliked = Math.max(0, currentLikes + (isLiked ? 1 : -1));
        saveLikes();
        showFeedbacks(feedbacks);
        await patchData("feedbacks", id, {
            isliked: feedback.isliked
        });
    }
    if (button.matches(".item__edit")) {
        openModal(feedback);
    }

    if (button.matches(".item__delete")) {
        await deleteData("feedbacks", id);
        await renderFeedbacks();
    }
    if (button.matches(".reply__like")) {
        const reply = feedback.replies.find((item) => item.repliesId == replyId);
        if (!reply) return;
        const replyKey = `${id}:${replyId}`;
        const isLiked = toggleInArray(likedReplies, replyKey);
        const currentLikes = Number(reply.isliked) || 0;
        reply.isliked = Math.max(0, currentLikes + (isLiked ? 1 : -1));
        saveLikes();
        showFeedbacks(feedbacks);
        await patchData(`feedbacks/${id}/replies`, replyId, {
            isliked: reply.isliked
        });
    }
    if (button.matches(".reply__delete")) {
        await deleteData(`feedbacks/${id}/replies`, replyId);
        await renderFeedbacks();
    }
});
list.addEventListener("submit", async (evt) => {
    const replyForm = evt.target.closest(".reply-form");
    if (!replyForm) return;
    evt.preventDefault();
    const id = replyForm.dataset.id;
    const elements = replyForm.elements;
    const username = elements.username.value.trim();
    const body = elements.body.value.trim();
    const button = replyForm.querySelector(".reply-form__submit");
    if (username && body) {
        button.textContent = "...";
        button.disabled = true;
        await postData(`feedbacks/${id}/replies`, {
            username,
            body
        });
        feedbacks = (await getData("feedbacks")) || feedbacks;
        showFeedbacks(feedbacks);
    }
});
feedbackForm.addEventListener("submit", async (evt) => {
    evt.preventDefault();
    const elements = evt.target.elements;
    const username = elements["feedback-username"].value.trim();
    const body = elements["feedback-body"].value.trim();
    const button = elements["feedback-button"];
    if (username && body) {
        button.disabled = true;
        if (editingId !== null) {
            button.textContent = "Saqlanmoqda...";
            await patchData("feedbacks", editingId, {
                username,
                body
            });
            const feedback = findFeedback(editingId);
            if (feedback) {
                feedback.username = username;
                feedback.body = body;
            }
        } else {
            button.textContent = "Yuborilmoqda...";
            const newFeedback = await postData("feedbacks", {
                username,
                body
            });
            feedbacks.unshift({
                replies: [],
                isliked: 0,
                ...newFeedback
            });
        }
        showFeedbacks(feedbacks);
        button.disabled = false;
        feedbackForm.reset();
        closeModal();
        await renderFeedbacks();
    }
});
renderFeedbacks();