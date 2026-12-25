package database

import (
	"backend/internal/cache"
	"backend/internal/handlers"
	"backend/internal/models"
	"backend/internal/repository"
	"backend/internal/service"
	"github.com/gin-gonic/gin"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestEditUserPassword(t *testing.T) {
	tx := testSchema(t)
	if err := Migrate(tx); err != nil {
		t.Fatal(err)
	}
	repo := repository.NewUserRepository(tx)
	user := models.User{Name: "Test", Email: "sample@example.com", Role: "admin", IsActive: true}
	if err := user.HashPassword("old-test-only"); err != nil {
		t.Fatal(err)
	}
	if err := repo.Create(t.Context(), &user); err != nil {
		t.Fatal(err)
	}
	h := handlers.NewUserHandler(service.NewUserService(repo, cache.NewNoOpCache()))
	for _, tt := range []struct {
		body, password string
		status         int
	}{
		{`{"password":"new-test-only"}`, "new-test-only", 200},
		{`{"name":"Test 2","password":""}`, "new-test-only", 200},
		{`{"password":"bad"}`, "new-test-only", 400},
	} {
		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request = httptest.NewRequest("PUT", "/", strings.NewReader(tt.body))
		h.UpdateUser(c, user.ID)
		got, err := repo.FindByID(t.Context(), user.ID)
		if w.Code != tt.status || err != nil || !got.CheckPassword(tt.password) {
			t.Fatalf("unexpected update result: %d, %v", w.Code, err)
		}
	}
}
