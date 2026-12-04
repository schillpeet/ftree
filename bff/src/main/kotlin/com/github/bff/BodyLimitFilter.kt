package com.github.bff

import com.github.bff.generated.model.ProblemCode
import com.github.bff.problem.ApiProblem
import jakarta.servlet.FilterChain
import jakarta.servlet.ReadListener
import jakarta.servlet.ServletInputStream
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletRequestWrapper
import jakarta.servlet.http.HttpServletResponse
import org.springframework.core.Ordered
import org.springframework.core.annotation.Order
import org.springframework.stereotype.Component
import org.springframework.web.filter.OncePerRequestFilter

// The largest body the API takes is a GEDCOM import of 5 MiB of text; photos are 2 MiB.
const val MAX_BODY_BYTES = 8 * 1024 * 1024

// Stops reading a request body after MAX_BODY_BYTES and answers 413, whatever Content-Length says and for chunked
// bodies too. Spring reads a whole body into memory before a controller can check its size, so without this one upload
// could use up the heap of the single BFF pod.
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class BodyLimitFilter : OncePerRequestFilter() {
    override fun doFilterInternal(request: HttpServletRequest, response: HttpServletResponse, filterChain: FilterChain) {
        filterChain.doFilter(
            object : HttpServletRequestWrapper(request) {
                private val limited by lazy { LimitedStream(request.inputStream) }

                override fun getInputStream(): ServletInputStream = limited
            },
            response,
        )
    }

    private class LimitedStream(private val body: ServletInputStream) : ServletInputStream() {
        private var remaining = MAX_BODY_BYTES

        override fun read(): Int = body.read().also { if (it >= 0) count(1) }

        override fun read(buffer: ByteArray, offset: Int, length: Int): Int = body.read(buffer, offset, length).also { if (it > 0) count(it) }

        override fun isFinished() = body.isFinished

        override fun isReady() = body.isReady

        override fun setReadListener(listener: ReadListener?) = body.setReadListener(listener)

        private fun count(bytes: Int) {
            remaining -= bytes
            if (remaining < 0) throw ApiProblem(ProblemCode.PHOTO_TOO_LARGE, TOO_LARGE)
        }
    }

    companion object {
        const val TOO_LARGE = "The request body is too large."
    }
}
