package handlers

import (
	"backend/internal/generated"
	"backend/internal/handlers/mapper"
	"backend/internal/models"
	"backend/internal/repository"
	"backend/internal/service"
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type PatientHandler struct {
	service service.PatientService
}

func NewPatientHandler(service service.PatientService) *PatientHandler {
	return &PatientHandler{service: service}
}

func (h *PatientHandler) ListPatients(c *gin.Context, params generated.ListPatientsParams) {
	page := 1
	perPage := 10

	if params.Page != nil {
		page = *params.Page
	}
	if params.PerPage != nil {
		perPage = *params.PerPage
	}

	// Build filter from params
	filter := repository.PatientFilter{}
	if params.Search != nil {
		filter.Search = *params.Search
	}
	if params.Gender != nil {
		filter.Gender = string(*params.Gender)
	}
	if params.PatientType != nil {
		filter.PatientType = string(*params.PatientType)
	}

	patients, total, err := h.service.ListPatients(c.Request.Context(), page, perPage, filter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, generated.Error{
			Message: "Failed to fetch patients",
		})
		return
	}

	totalInt := int(total)

	c.JSON(http.StatusOK, gin.H{
		"data": mapper.ToGeneratedPatients(patients),
		"meta": generated.Meta{
			Page:    &page,
			PerPage: &perPage,
			Total:   &totalInt,
		},
	})
}

func (h *PatientHandler) CreatePatient(c *gin.Context) {
	var req generated.CreatePatientRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, generated.Error{
			Message: "Invalid request body",
		})
		return
	}

	patient := mapper.ToModelPatient(req)

	if err := h.service.CreatePatient(c.Request.Context(), patient); err != nil {
		c.JSON(http.StatusInternalServerError, generated.Error{
			Message: "Failed to create patient",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"data": mapper.ToGeneratedPatient(patient),
	})
}

func (h *PatientHandler) GetPatient(c *gin.Context, id generated.IdParam) {
	patient, err := h.service.GetPatient(c.Request.Context(), id)
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, generated.Error{
				Message: "Patient not found",
			})
			return
		}
		c.JSON(http.StatusInternalServerError, generated.Error{
			Message: "Failed to fetch patient",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": mapper.ToGeneratedPatient(patient),
	})
}

func (h *PatientHandler) UpdatePatient(c *gin.Context, id generated.IdParam) {
	var req generated.CreatePatientRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, generated.Error{
			Message: "Invalid request body",
		})
		return
	}

	patient := mapper.ToModelPatient(req)

	if err := h.service.UpdatePatient(c.Request.Context(), id, patient); err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, generated.Error{
				Message: "Patient not found",
			})
			return
		}
		c.JSON(http.StatusInternalServerError, generated.Error{
			Message: "Failed to update patient",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": mapper.ToGeneratedPatient(patient),
	})
}

func (h *PatientHandler) DeletePatient(c *gin.Context, id generated.IdParam) {
	if err := h.service.DeletePatient(c.Request.Context(), id); err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, generated.Error{
				Message: "Patient not found",
			})
			return
		}
		c.JSON(http.StatusInternalServerError, generated.Error{
			Message: "Failed to delete patient",
		})
		return
	}

	c.Status(http.StatusNoContent)
}

func (h *PatientHandler) ImportPatients(c *gin.Context) {
	if c.GetString("role") != "admin" {
		c.JSON(403, gin.H{"message": "Admin access required"})
		return
	}
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 1024*1024)
	var req generated.ImportPatientsJSONBody
	if err := c.ShouldBindJSON(&req); err != nil || len(req.Patients) < 1 || len(req.Patients) > 1000 {
		c.JSON(400, gin.H{"message": "Invalid patient batch"})
		return
	}
	patients := make([]models.Patient, len(req.Patients))
	for i, row := range req.Patients {
		patients[i] = *mapper.ToModelPatient(row)
	}
	issues, err := h.service.ImportPatients(c.Request.Context(), patients, req.Commit)
	if err != nil {
		c.JSON(500, gin.H{"message": "Patient import failed"})
		return
	}
	inserted := 0
	if req.Commit && len(issues) == 0 {
		inserted = len(patients)
	}
	c.JSON(200, gin.H{"inserted": inserted, "issues": issues})
}
